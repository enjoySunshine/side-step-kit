"use strict";

const { toNumber } = require("../utils");

/**
 * AudioListener represents the position and orientation of the listener.
 *
 * The default coordinate frame follows the Web Audio convention:
 *   position  : (0, 0, 0)
 *   forward   : (0, 0, -1)
 *   up        : (0, 1, 0)
 */
class AudioListener {
  /**
   * @param {AudioContext} context
   */
  constructor(context) {
    this.context = context;

    this._positionX = 0;
    this._positionY = 0;
    this._positionZ = 0;

    this._forwardX = 0;
    this._forwardY = 0;
    this._forwardZ = -1;

    this._upX = 0;
    this._upY = 1;
    this._upZ = 0;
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
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {number} z
   * @param {number} xUp
   * @param {number} yUp
   * @param {number} zUp
   */
  setOrientation(x, y, z, xUp, yUp, zUp) {
    this._forwardX = toNumber(x);
    this._forwardY = toNumber(y);
    this._forwardZ = toNumber(z);
    this._upX = toNumber(xUp);
    this._upY = toNumber(yUp);
    this._upZ = toNumber(zUp);
  }

  /**
   * @return {number}
   */
  getPositionX() {
    return this._positionX;
  }

  /**
   * @return {number}
   */
  getPositionY() {
    return this._positionY;
  }

  /**
   * @return {number}
   */
  getPositionZ() {
    return this._positionZ;
  }

  /**
   * @return {number}
   */
  getForwardX() {
    return this._forwardX;
  }

  /**
   * @return {number}
   */
  getForwardY() {
    return this._forwardY;
  }

  /**
   * @return {number}
   */
  getForwardZ() {
    return this._forwardZ;
  }

  /**
   * @return {number}
   */
  getUpX() {
    return this._upX;
  }

  /**
   * @return {number}
   */
  getUpY() {
    return this._upY;
  }

  /**
   * @return {number}
   */
  getUpZ() {
    return this._upZ;
  }
}

module.exports = AudioListener;
