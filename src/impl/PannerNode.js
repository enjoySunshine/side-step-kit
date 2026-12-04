"use strict";

const BasePannerNode = require("./BasePannerNode");
const PannerNodeDSP = require("./dsp/PannerNode");
const { toNumber } = require("../utils");

class PannerNode extends BasePannerNode {
  /**
   * @param {AudioContext} context
   * @param {object}       opts
   */
  constructor(context, opts) {
    super(context, opts);

    // Source position in the listener/world coordinate frame. The default
    // value is the origin, but spatial rendering is only activated once
    // setPosition() has been called (the "unplaced" state keeps the legacy
    // passthrough behaviour).
    this._positionX = 0;
    this._positionY = 0;
    this._positionZ = 0;
    this._positionSet = false;

    // Source orientation (used by the directional cone). The Web Audio
    // default faces along -Z with +Y up.
    this._orientationX = 0;
    this._orientationY = 0;
    this._orientationZ = -1;

    // Source velocity, recorded for completeness / future Doppler use.
    this._velocityX = 0;
    this._velocityY = 0;
    this._velocityZ = 0;
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {number} z
   */
  setPosition(x, y, z) {
    this._positionX = toNumber(x);
    this._positionY = toNumber(y);
    this._positionZ = toNumber(z);
    this._positionSet = true;
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {number} z
   */
  setOrientation(x, y, z) {
    this._orientationX = toNumber(x);
    this._orientationY = toNumber(y);
    this._orientationZ = toNumber(z);
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {number} z
   */
  setVelocity(x, y, z) {
    this._velocityX = toNumber(x);
    this._velocityY = toNumber(y);
    this._velocityZ = toNumber(z);
  }
}

Object.assign(PannerNode.prototype, PannerNodeDSP);

module.exports = PannerNode;
