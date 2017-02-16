
class Draggables {

  Point[] draggables;
  //A stack of indeces. The index of a dragged point is moved to the last position in stack.
  //Draw points in stack-order, update move in reverse stack-order
  int[] stack;
  int draggedPoint = -1;
  float radius;
  boolean[] locked;

  Draggables(Point[] p, float radius){
    draggables = new Point[p.length];
    stack = new int[p.length];
    locked = new boolean[p.length];
    for (int i=0; i<p.length; i++) {
      draggables[i] = new Point(p[i].x, p[i].y, p[i].textColor, p[i].fColor, p[i].r, p[i].t);
      stack[i] = i;
      locked[i] = false;
    }
    this.radius = radius;
  }

  float getX(int i) {
    return draggables[i].x;
  }

  float getY(int i) {
    return draggables[i].y;
  }

  Point getPoint(int i) {
    return draggables[i];
  }

  void setX(float x, int i) {
    draggables[i].x =x;
  }

  void setY(float y, int i) {
    draggables[i].y =y;
  }

  void lock(int i) {
    locked[i] = true;
    draggables[i].lock();
  }

  void unLock(int i) {
    locked[i] = false;
    draggables[i].unLock();
  }

  int size() {
    return draggables.length;
  }

  //assumes there is an area at bottom of height buttonH, where buttonH is a global variable
  void update() {
    float mx = mouseX;
    float my = mouseY;
    if (mousePressed) {
      for (int k=(stack.length-1); k>-1; k--) {
        int i = stack[k];
        if (!locked[i]) {
          if (draggedPoint == -1) {
            if (dist(draggables[i].x, draggables[i].y, mx, my)<=radius) {
              draggedPoint = i;
              moveToLast(k);
            }
          } else if (mx >0 && my>0 && mx<width && my<(height-buttonH-radius)) {
              draggables[draggedPoint].x = mx;
              draggables[draggedPoint].y = my;
          }
        }
      }
    }
  }

  void redraw() {
    for (int i=0; i<draggables.length; i++) {
      draggables[stack[i]].redraw();
    }
  }

  void release() {
    draggedPoint = -1;
  }

  //place the dragged index at the last position in the stack of indeces
  void moveToLast(int i) {
    int temp = stack[i];
    for (int k=i; k<(stack.length-1); k++) {
      stack[k] = stack[k+1];
    }
    stack[stack.length-1] = temp;
  }

}
