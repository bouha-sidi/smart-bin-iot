#include <Arduino.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <ESP32Servo.h>

/* ================= WIFI ================= */
const char *WIFI_SSID = "iPhone"; // ⚠️ même Wi-Fi que le PC
const char *WIFI_PASS = "49882009";

/* ================= API ================= */
// ⚠️ IP DU PC (ipconfig) → 192.168.1.1
const char *API_URL = "http://172.20.10.2:3000/api/readings";

/* ================= BIN ================= */
const char *BIN_ID = "BIN-001";

/* ================= PINS ================= */
// Capteur intérieur (niveau)
#define TRIG_INT 5
#define ECHO_INT 23

// Capteur extérieur (main)
#define TRIG_EXT 14
#define ECHO_EXT 21

// Servo
#define SERVO_PIN 13

/* ================= CALIBRATION ================= */
float BIN_EMPTY_CM = 40.0; // poubelle vide
float BIN_FULL_CM = 8.0;   // poubelle pleine

float OPEN_TRIGGER_CM = 25.0;
int SERVO_CLOSED = 0;
int SERVO_OPEN = 90;

/* ================= TIMERS ================= */
unsigned long lastOpenMs = 0;
unsigned long lastSendMs = 0;

const unsigned long OPEN_COOLDOWN_MS = 5000;
const unsigned long SEND_EVERY_MS = 15000;

/* ================= FILTER ================= */
const float MIN_VALID_CM = 2.0;
const float MAX_VALID_CM = 300.0;
const int PULSE_TIMEOUT_US = 30000;

Servo lidServo;

/* ================= ULTRASONIC ================= */
float readDistanceCM(int trig, int echo)
{
  digitalWrite(trig, LOW);
  delayMicroseconds(2);
  digitalWrite(trig, HIGH);
  delayMicroseconds(10);
  digitalWrite(trig, LOW);

  long duration = pulseIn(echo, HIGH, PULSE_TIMEOUT_US);
  if (duration <= 0)
    return -1;

  float cm = duration * 0.0343 / 2.0;
  if (cm < MIN_VALID_CM || cm > MAX_VALID_CM)
    return -1;
  return cm;
}

float averageDistanceCM(int trig, int echo, int samples = 5)
{
  float sum = 0;
  int count = 0;

  for (int i = 0; i < samples; i++)
  {
    float d = readDistanceCM(trig, echo);
    if (d > 0)
    {
      sum += d;
      count++;
    }
    delay(30);
  }
  return count ? sum / count : -1;
}

/* ================= FILL LEVEL ================= */
int calcFillPercent(float cm)
{
  if (cm < 0)
    return -1;
  float pct = (BIN_EMPTY_CM - cm) / (BIN_EMPTY_CM - BIN_FULL_CM) * 100.0;
  pct = constrain(pct, 0, 100);
  return (int)(pct + 0.5);
}

/* ================= SEND DATA ================= */
void sendReading(int fill, float inside, float outside)
{
  if (WiFi.status() != WL_CONNECTED)
  {
    Serial.println("❌ WiFi disconnected");
    return;
  }

  HTTPClient http;
  http.begin(API_URL);
  http.addHeader("Content-Type", "application/json");

  String json =
      "{"
      "\"binId\":\"" +
      String(BIN_ID) + "\","
                       "\"fillLevel\":" +
      String(fill) + ","
                     "\"distanceInsideCm\":" +
      String(inside, 1) + ","
                          "\"distanceOutsideCm\":" +
      String(outside < 0 ? -1 : outside, 1) +
      "}";

  Serial.println("POST -> " + String(API_URL));
  int code = http.POST(json);

  Serial.print("POST code = ");
  Serial.println(code);

  if (code > 0)
  {
    Serial.println(http.getString());
  }
  else
  {
    Serial.println(http.errorToString(code));
  }

  http.end();
}

/* ================= WIFI ================= */
void connectWiFi()
{
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);

  Serial.print("Connexion WiFi");
  unsigned long start = millis();

  while (WiFi.status() != WL_CONNECTED && millis() - start < 20000)
  {
    Serial.print(".");
    delay(500);
  }

  if (WiFi.status() == WL_CONNECTED)
  {
    Serial.println("\n✅ WiFi connecté !");
    Serial.print("ESP32 IP: ");
    Serial.println(WiFi.localIP());
    Serial.print("Gateway: ");
    Serial.println(WiFi.gatewayIP());
  }
  else
  {
    Serial.println("\n❌ WiFi FAILED");
  }
}

/* ================= SETUP ================= */
void setup()
{
  Serial.begin(115200);

  pinMode(TRIG_INT, OUTPUT);
  pinMode(ECHO_INT, INPUT);
  pinMode(TRIG_EXT, OUTPUT);
  pinMode(ECHO_EXT, INPUT);

  lidServo.attach(SERVO_PIN);
  lidServo.write(SERVO_CLOSED);

  connectWiFi();
}

/* ================= LOOP ================= */
void loop()
{
  if (WiFi.status() != WL_CONNECTED)
  {
    connectWiFi();
    delay(2000);
    return;
  }

  float inside = averageDistanceCM(TRIG_INT, ECHO_INT);
  float outside = averageDistanceCM(TRIG_EXT, ECHO_EXT);
  int fill = calcFillPercent(inside);

  Serial.printf("Inside: %.2f | Fill: %d%% | Outside: %.2f\n",
                inside, fill, outside);

  unsigned long now = millis();

  // Ouverture automatique
  if (outside > 0 && outside <= OPEN_TRIGGER_CM &&
      now - lastOpenMs > OPEN_COOLDOWN_MS)
  {
    lastOpenMs = now;
    Serial.println("🟢 Ouverture couvercle");
    lidServo.write(SERVO_OPEN);
    delay(1500);
    lidServo.write(SERVO_CLOSED);
  }

  // Envoi API
  if (now - lastSendMs > SEND_EVERY_MS && fill >= 0 && inside > 0)
  {
    lastSendMs = now;
    sendReading(fill, inside, outside);
  }

  delay(250);
}
