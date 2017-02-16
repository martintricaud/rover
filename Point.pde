class Point {
  float x, y, r;
  color textColor, fColor;
  String t;
  boolean locked = false;

  Point(float x, float y, color textColor, color fColor, float r, String t) {
    this.x = x;
    this.y = y;
    this.r = r;
    this.textColor = textColor;
    this.fColor = fColor;
    this.t = t;
  }

  void redraw() {
    noStroke();
    ellipseMode(RADIUS);
    textSize(r);
    textAlign(CENTER, CENTER);
    if (locked) {
      fill(120);
    } else {
      fill(fColor);
    }
    ellipse(x, y, r, r);
    fill(textColor);
    text(t, x, y);
  }

  void lock() {
    locked = true;
  }

  void unLock() {
    locked = false;
  }

}
