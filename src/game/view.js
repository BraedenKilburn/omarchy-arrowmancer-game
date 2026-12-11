'use strict';
// How much of the world the window shows. The world is drawn at PX render pixels a unit and scaled up.

const View = {
  halfW: 11.5, height: 13, top: 9.5, bottom: -3.5,

  resized() {
    const aspect = innerWidth / innerHeight;
    this.height = snap(Math.max(13, 23 / aspect));       // whole render pixels, so rows stay on the grid
    this.halfW = this.height * aspect / 2;
    this.top = this.bottom + this.height;
    const middle = this.bottom + this.height / 2;
    camera.fov = 20; camera.near = 1; camera.far = 500;
    camera.position.set(0, middle, (this.height / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.lookAt(0, middle, 0);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min((this.height * PX + 0.01) / innerHeight, devicePixelRatio));
    renderer.setSize(innerWidth, innerHeight);
  },
};
