//Ce programme réutilise une partie du code disponible ici https://www.openprocessing.org/sketch/128912

int pitchMin=52; //valeur minimum du pitch
int pitchMax=75; //valeur maximum du pitch
float speed=0.0006;//vitesse de déplacement du curseur
PImage bg; //image d'arriere plan
String imageSource="moonlanding2.jpg"; //fichier image d'arriere plan. Valeurs possibles: pixelart.png, moonlanding.jpg, NewWave.jpg

import oscP5.*;// librairie externe pour l'OSC
import netP5.*;// librairie standard pour la communication réseau
int closed = 0;
OscP5 oscP5;// Déclaration d'un objet OscP5: le serveur
NetAddress processingRemoteLocation, pureDataRemoteLocation, superColliderRemoteLocation;// Déclaration d'une adresse réseau pour l'envoi de messages.


PVector[] ctr, anc;  //points de controle et points d'ancrage de la courbe
Draggables p;       //objet pour gérer les points déplaçables
Point[] points; //objet pour gérer les vertex
int[] brightnessMap;//tableau de valeurs de luminosités
float[] pitchMap;//tableau de valeurs de pitch
OptionsButton showClosedButton; //options du bouton pour ouvrir et fermer la spline

float[] message;//tableau de messages à envoyer à puredata
float[] value;//tableau des arguments lus par OSC
color red, yellow, white, blue, black, green, gray;
float time = 0;
int buttonH = 30;
int pCount = 0;
float radius = 20, smallRadius = 10; //rayon des points de control
int cPheight=11;//hauteur du curseur
float f = 0;//initialisation de la position du pixel
void setup() {
        oscP5 = new OscP5(this,12000);// Mise au point des adresses pour les envois OSC: IP + Port
        processingRemoteLocation = new NetAddress("127.0.0.1",12000);// Adresse pour le serveur OSC Processing
        pureDataRemoteLocation = new NetAddress("127.0.0.1",12001);// Adresse pour le serveur OSC PureData
        superColliderRemoteLocation = new NetAddress("127.0.0.1",12002);// Adresse pour le serveur OSC Processing
        size(800, 698);
        bg = loadImage(imageSource);
        smooth();
        frameRate(30);
        red = color(186, 45, 50);
        white = color(254, 254, 246);
        black = color(2, 4, 8);
        green = color(70, 170, 48);
        yellow = color(247, 220, 89);
        blue = color(7, 39, 136);
        gray = color(120);
        PFont pf = createFont("Helvetica-Bold", 20);
        textFont(pf);
        float dx = width/10;
        float dy = (height-buttonH-8)/10;
        Point[] points = new Point[5];
        points[0] = new Point( 3*dx, 9*dy, white, red, radius, "");
        points[1] = new Point( dx, 4*dy, white, red, radius, "");
        points[2] = new Point( 4*dx, dy, white, red, radius, "");
        points[3] = new Point( 9*dx, 5*dy, white, red, radius, "");
        points[4] = new Point( 8*dx, 8*dy, white, red, radius, "");
        p = new Draggables(points, radius);
        String[] options = {"show closed curve", "show open curve"};
        makeControlPoints();
        makeAnchorPoints();
        showClosedButton = new OptionsButton(width-220, height-buttonH, 220, buttonH, white, color(100), options, closed);
        pitchMap=new float [11];
        brightnessMap = new int[11];
        message = new float[11];
        value=new float[11];
}


void draw(){
        f += speed;

        background(bg);
        noFill();
        stroke( 255 );

        time = (time+0.005) % 2;
        showClosedButton.redraw();
        p.update();
        updateControlPoints();
        updateAnchorPoints();
        drawBezierCurve();
        drawAShape();
        p.redraw();
        drawPoints();
        moveCursor(f,0,0);
}
//Fonction récursive pour déplacer le curseur, détecter les pixels sous-jacent à la ligne orange et envoyer les infos à pure data;
void moveCursor(float f,int i, int j){
        if (i<anc.length-1) {
                if (f < i+1) {
                        println("test "+f+" "+i+"|  ");
                        float xCursor = bezierPoint(anc[i].x, ctr[j].x, ctr[j+1].x, anc[i+1].x, f-i);
                        float yCursor = bezierPoint(anc[i].y, ctr[j].y, ctr[j+1].y, anc[i+1].y, f-i);
                        fill(255);
                        ellipse( xCursor, yCursor, 10, 10 );
                        float tx = bezierTangent(anc[i].x, ctr[j].x, ctr[j+1].x, anc[i+1].x, f-i);
                        float ty = bezierTangent(anc[i].y, ctr[j].y, ctr[j+1].y, anc[i+1].y, f-i);
                        float a = atan2(ty, tx);
                        a -= HALF_PI;
                        stroke(255, 102, 0);
                        //Création d'une ligne perpendiculaire à la tangeante
                        line(-cos(a)*10+xCursor,-sin(a)*10+ yCursor, cos(a)*10 + xCursor, sin(a)*10 + yCursor);
                        OscMessage myMessage = new OscMessage("/OSC_comm/test");
                        //récupération des 11 pixels (pixel central + 5 pixels de part et d'autre de la ligne)
                        for(int v=0; v<11; v++) {
                                float bright=brightness(bg.get(int(cos(a)*(v-5)+xCursor),int(sin(a)*(v-5)+ yCursor)));
                                brightnessMap[v]=int(bright);
                                float pitch= map( brightnessMap[v], 0, 255, pitchMin, pitchMax);
                                pitchMap[v]=int(pitch);
                                myMessage.add(pitchMap[v]);

                                println(pitchMap[v]+"   ");
                        }
                        oscP5.send(myMessage, processingRemoteLocation);
                        oscP5.send(myMessage, pureDataRemoteLocation);
                        oscP5.send(myMessage, superColliderRemoteLocation);
                        println(myMessage);
                }
                else {
                        i++;
                        j+=2;
                        moveCursor(f,i,j);
                }
        }
        else{
                f=f-4;
                i=0;
                j=0;
                moveCursor(f,i,j);
        }
}

//Dessiner le contour à partir des points de controles définis
void mouseReleased() {
        p.release();
}

void mouseClicked() {
        showClosedButton.click();
        int newOption = showClosedButton.getOption();
        if (newOption != closed) {
                closed = newOption;
                makeControlPoints();
                makeAnchorPoints();
        }
}

void makeControlPoints() {
        if (closed == 1) {
                ctr = new PVector[p.size()*2];
        } else {
                ctr = new PVector[(p.size()-1)*2];
        }
}

void makeAnchorPoints() {
        if (closed == 1) {
                anc = new PVector[p.size()+1];
        } else {
                anc = new PVector[p.size()];
        }
}

void updateControlPoints() {
        int j = 0;
        for (int i=0; i<(p.size()-1); i++) {
                float dx = p.getX(i+1)-p.getX(i);
                float dy = p.getY(i+1)-p.getY(i);
                ctr[j] = new PVector(p.getX(i)+dx/3, p.getY(i)+dy/3);
                ctr[j+1] = new PVector(p.getX(i)+2*dx/3, p.getY(i)+2*dy/3);
                j += 2;
        }
        if (closed == 1) {
                PVector last = new PVector(p.getX(p.size()-1), p.getY(p.size()-1));
                float dx = p.getX(0)-last.x;
                float dy = p.getY(0)-last.y;
                ctr[j] = new PVector(last.x+dx/3, last.y+dy/3);
                ctr[j+1] = new PVector(last.x+2*dx/3, last.y+2*dy/3);
        }
}

void updateAnchorPoints() {
        if (closed == 1) {
                anc[0] = new PVector((ctr[0].x+ctr[ctr.length-1].x)/2, (ctr[0].y+ctr[ctr.length-1].y)/2);
                anc[anc.length-1] = new PVector(anc[0].x, anc[0].y);
        } else {
                anc[0] = new PVector(p.getX(0), p.getY(0));
                anc[anc.length-1] = new PVector(p.getX(p.size()-1), p.getY(p.size()-1));
        }
        int j = 1;
        for (int i = 1; i<(anc.length-1); i++) {
                anc[i] = new PVector((ctr[j].x+ctr[j+1].x)/2, (ctr[j].y+ctr[j+1].y)/2);
                j += 2;
        }
}

void drawBezierCurve() {
        stroke(yellow);
        strokeWeight(5);
        noFill();
        beginShape();
        vertex(anc[0].x, anc[0].y);
        int j = 0;
        for (int i = 1; i<anc.length; i++) {
                bezierVertex(ctr[j].x, ctr[j].y, ctr[j+1].x, ctr[j+1].y, anc[i].x, anc[i].y);
                j += 2;
        }
        endShape();
}

void drawAShape() {
        stroke(yellow);
        strokeWeight(2);
        for (int i = 1; i<ctr.length-2; i +=2) {
                line(ctr[i].x, ctr[i].y, ctr[i+1].x, ctr[i+1].y);
        }
        if (closed == 1) {
                line(ctr[0].x, ctr[0].y, ctr[ctr.length-1].x, ctr[ctr.length-1].y);
        }
        strokeWeight(5);
        stroke(red); //draw segments between points
        for (int i=0; i<(p.size()-1); i++) {
                line(p.getX(i), p.getY(i), p.getX(i+1), p.getY(i+1));
        }
        if (closed == 1) {
                stroke(red, 100);
                line(p.getX(0), p.getY(0), p.getX(p.size()-1), p.getY(p.size()-1));
        }

}

void drawPoints() {
        noStroke();
        fill(yellow);
        int r = 7;
        for (int i = 0; i<anc.length; i++) {
                ellipse(anc[i].x, anc[i].y, r, r);
        }
        fill(blue);
        for (int i = 0; i<ctr.length; i++) {
                ellipse(ctr[i].x, ctr[i].y, r, r);
        }
}

// Evènement pour la réception de messages OSC
void oscEvent(OscMessage theOscMessage) {
        // Vérification du pattern d'adresse
        if (theOscMessage.checkAddrPattern("/OSC_comm/test")==true) {
                // Vérification du typetag
                if (theOscMessage.checkTypetag("fffffffffff")) {
                        // Lecture des arguments et traitement
                        for (int i=0; i<cPheight; i++) {
                                value[i] = theOscMessage.get(i).floatValue();
                        }
                        print("### received an osc message /OSC_comm/test with typetag ifs.");
                        return;
                }
        }
        println("### received an osc message. with address pattern "+theOscMessage.addrPattern());
}

//méthode pour mettre en pause
void keyPressed(){
        if (looping) {
                noLoop();
        }
        else loop();
}