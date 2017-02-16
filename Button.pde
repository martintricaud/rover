class Button {
  float x, y, w, h;
  color sColor, fColor;
  float radius;
  float sWeight = 4;
  int mode = 4;

  Button(float x, float y, float w, float h, color sColor, color fColor) {
    this.x = x;
    this.y = y;
    this.w = w-sWeight;
    this.h = h-sWeight;
    this.sColor = sColor;
    this.fColor = fColor;
    this.radius = radius;
  }

  void redraw() {
    float mx = mouseX;
    float my = mouseY;
    fill(fColor);
    stroke(sColor);
    strokeWeight(4);
    rect(x, y, w, h, 10);
    //show a hover effect
    if (mx>x && mx<(x+w) && my>y && my<(y+h)) {
      stroke(50);
      fill(250,100);
      rect(x, y, w, h, 10);
    }
  }
}
