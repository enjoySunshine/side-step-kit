"use strict";

/**
 * Equal-power / distance model processing for PannerNode.
 *
 * The node is a stereo output node. For a mono source the sample is scaled by
 * a pair of equal-power gains derived from the source position relative to the
 * listener, together with the distance attenuation and the directional cone
 * gain.
 */

/**
 * Distance gain for the three Web Audio distance models.
 *
 * @param {string} distanceModel
 * @param {number} distance
 * @param {number} refDistance
 * @param {number} rolloffFactor
 * @param {number} maxDistance
 * @return {number}
 */
function computeDistanceGain(distanceModel, distance, refDistance, rolloffFactor, maxDistance) {
  switch (distanceModel) {
    case "linear": {
      let gain = 1 - rolloffFactor * (distance - refDistance) / (maxDistance - refDistance);

      if (gain < 0) {
        gain = 0;
      } else if (gain > 1) {
        gain = 1;
      }

      return gain;
    }
    case "exponential":
      return Math.pow(distance / refDistance, -rolloffFactor);
    case "inverse":
    default:
      return refDistance / (refDistance + rolloffFactor * (distance - refDistance));
  }
}

/**
 * Directional cone gain. The default cone (inner/outer angle 360 degrees)
 * covers every direction and therefore always returns exactly 1.
 *
 * @param {PannerNode} panner
 * @return {number}
 */
function computeConeGain(panner) {
  const coneInnerAngle = panner._coneInnerAngle;
  const coneOuterAngle = panner._coneOuterAngle;
  const coneOuterGain = panner._coneOuterGain;

  if (coneInnerAngle >= 360 && coneOuterAngle >= 360) {
    return 1;
  }

  const listener = panner.context.getListener();

  // Vector from the source (cone apex) toward the listener.
  let lx = listener._positionX - panner._positionX;
  let ly = listener._positionY - panner._positionY;
  let lz = listener._positionZ - panner._positionZ;

  const listenerDistance = Math.sqrt(lx * lx + ly * ly + lz * lz);

  if (listenerDistance === 0) {
    return 1;
  }

  lx /= listenerDistance;
  ly /= listenerDistance;
  lz /= listenerDistance;

  // Cone axis is the panner's own orientation.
  let ax = panner._orientationX;
  let ay = panner._orientationY;
  let az = panner._orientationZ;

  const axisLength = Math.sqrt(ax * ax + ay * ay + az * az);

  if (axisLength > 0) {
    ax /= axisLength;
    ay /= axisLength;
    az /= axisLength;
  }

  const cosAngle = Math.max(-1, Math.min(1, lx * ax + ly * ay + lz * az));
  const angle = Math.acos(cosAngle);

  // Cone angles are stored in degrees; the half angles are needed in radians.
  const innerHalfAngle = coneInnerAngle * Math.PI / 360;
  const outerHalfAngle = coneOuterAngle * Math.PI / 360;

  if (angle <= innerHalfAngle) {
    return 1;
  }

  if (angle >= outerHalfAngle) {
    return coneOuterGain;
  }

  const t = (angle - innerHalfAngle) / (outerHalfAngle - innerHalfAngle);

  return 1 + (coneOuterGain - 1) * t;
}

/**
 * Compute the static left/right gains for the current listener/source pose.
 *
 * The listener frame uses forward `f` (default (0,0,-1)) and up `u`
 * (default (0,1,0)); the right axis is `r = f x u` (default (1,0,0)).
 * The azimuth `a = atan2(d . r, d . f)` is 0 straight ahead and +PI/2 to
 * the listener's right. The equal-power curve maps a = 0 to the center pair
 * (cos(PI/4), sin(PI/4)) and a = PI/2 to the hard-right pair
 * (cos(PI/2), sin(PI/2)).
 *
 * @param {PannerNode} panner
 * @return {{ gainL: number, gainR: number }}
 */
function computeGains(panner) {
  const listener = panner.context.getListener();

  const dx = panner._positionX - listener._positionX;
  const dy = panner._positionY - listener._positionY;
  const dz = panner._positionZ - listener._positionZ;

  let fx = listener._forwardX;
  let fy = listener._forwardY;
  let fz = listener._forwardZ;
  let ux = listener._upX;
  let uy = listener._upY;
  let uz = listener._upZ;

  const forwardLength = Math.sqrt(fx * fx + fy * fy + fz * fz);

  if (forwardLength > 0) {
    fx /= forwardLength;
    fy /= forwardLength;
    fz /= forwardLength;
  }

  const upLength = Math.sqrt(ux * ux + uy * uy + uz * uz);

  if (upLength > 0) {
    ux /= upLength;
    uy /= upLength;
    uz /= upLength;
  }

  // right = forward x up
  const rx = fy * uz - fz * uy;
  const ry = fz * ux - fx * uz;
  const rz = fx * uy - fy * ux;

  const forwardAmount = dx * fx + dy * fy + dz * fz;
  const rightAmount = dx * rx + dy * ry + dz * rz;

  const azimuth = Math.atan2(rightAmount, forwardAmount);

  // Equal-power pan angle: center -> PI/4, hard right -> PI/2.
  const panRadian = (azimuth + Math.PI / 2) / 2;

  let gainL = Math.cos(panRadian);
  let gainR = Math.sin(panRadian);

  const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const distanceGain = computeDistanceGain(
    panner._distanceModel,
    distance,
    panner._refDistance,
    panner._rolloffFactor,
    panner._maxDistance
  );
  const coneGain = computeConeGain(panner);

  gainL = gainL * distanceGain * coneGain;
  gainR = gainR * distanceGain * coneGain;

  return { gainL, gainR };
}

const PannerNodeDSP = {
  dspProcess() {
    const inputBus = this.inputs[0].bus;
    const outputBus = this.outputs[0].bus;

    // Before setPosition() has ever been called the node keeps the original
    // pass-through behaviour (the "unplaced" output is left-only).
    if (!this._positionSet) {
      outputBus.zeros();
      outputBus.sumFrom(inputBus);
      return;
    }

    if (inputBus.isSilent) {
      outputBus.zeros();
      return;
    }

    const { gainL, gainR } = computeGains(this);
    const outputs = outputBus.getMutableData();
    const inputs = inputBus.getChannelData();
    const blockSize = this.blockSize;
    const numberOfInputChannels = inputs.length;

    for (let i = 0; i < blockSize; i++) {
      let sample = 0;

      for (let ch = 0; ch < numberOfInputChannels; ch++) {
        sample += inputs[ch][i];
      }

      outputs[0][i] = sample * gainL;
      outputs[1][i] = sample * gainR;
    }
  }
};

module.exports = PannerNodeDSP;
