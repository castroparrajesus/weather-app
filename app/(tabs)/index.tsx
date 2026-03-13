import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const API_KEY = "99835afa56eea66544c7b18d2299b83f";
const { width, height } = Dimensions.get("window");

const THEMES: any = {
  Clear: {
    colors: ["#0f4c81", "#1565c0", "#1e88e5"],
    accent: "#FFD54F",
    icon: "☀️",
  },
  Clouds: {
    colors: ["#263238", "#37474f", "#455a64"],
    accent: "#90A4AE",
    icon: "⛅",
  },
  Rain: {
    colors: ["#0d1b2a", "#1b2f45", "#1e3a5f"],
    accent: "#64B5F6",
    icon: "🌧️",
  },
  Drizzle: {
    colors: ["#0d2137", "#1565c0", "#1976d2"],
    accent: "#81D4FA",
    icon: "🌦️",
  },
  Thunderstorm: {
    colors: ["#0a0a0a", "#1a1a2e", "#16213e"],
    accent: "#CE93D8",
    icon: "⛈️",
  },
  Snow: {
    colors: ["#1a237e", "#283593", "#303f9f"],
    accent: "#E3F2FD",
    icon: "❄️",
  },
  Mist: {
    colors: ["#1c313a", "#263238", "#37474f"],
    accent: "#B0BEC5",
    icon: "🌫️",
  },
  Default: {
    colors: ["#0f4c81", "#1565c0", "#1e88e5"],
    accent: "#FFD54F",
    icon: "🌤️",
  },
};

export default function WeatherApp() {
  const [city, setCity] = useState("");
  const [weather, setWeather] = useState<any>(null);
  const [forecast, setForecast] = useState<any[]>([]);
  const [hourly, setHourly] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isCelsius, setIsCelsius] = useState(true);
  const [cities, setCities] = useState<any[]>([]);
  const [showCities, setShowCities] = useState(false);
  const [searching, setSearching] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;

  const convertTemp = (c: number) =>
    isCelsius ? `${Math.round(c)}°` : `${Math.round((c * 9) / 5 + 32)}°`;

  const condition = weather?.weather[0]?.main || "Default";
  const theme = THEMES[condition] || THEMES.Default;

  const getEmoji = (main: string) =>
    ({
      Clear: "☀️",
      Clouds: "⛅",
      Rain: "🌧️",
      Drizzle: "🌦️",
      Thunderstorm: "⛈️",
      Snow: "❄️",
      Mist: "🌫️",
    })[main] || "🌡️";

  const formatHour = (dt: number) =>
    new Date(dt * 1000).toLocaleTimeString("es-CO", {
      hour: "2-digit",
      minute: "2-digit",
    });

  const formatDay = (dt_txt: string) =>
    new Date(dt_txt).toLocaleDateString("es-CO", { weekday: "long" });

  const formatTime = (unix: number) =>
    new Date(unix * 1000).toLocaleTimeString("es-CO", {
      hour: "2-digit",
      minute: "2-digit",
    });

  const animateIn = () => {
    fadeAnim.setValue(0);
    slideAnim.setValue(40);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const fetchWeather = async (q: string) => {
    if (!q.trim()) return Alert.alert("Escribe una ciudad");
    setLoading(true);
    setSearching(false);
    try {
      const [{ data: w }, { data: f }] = await Promise.all([
        axios.get("https://api.openweathermap.org/data/2.5/weather", {
          params: { q, appid: API_KEY, units: "metric", lang: "es" },
        }),
        axios.get("https://api.openweathermap.org/data/2.5/forecast", {
          params: { q, appid: API_KEY, units: "metric", lang: "es" },
        }),
      ]);
      setWeather(w);
      setHourly(f.list.slice(0, 8));
      setForecast(
        f.list.filter((_: any, i: number) => i % 8 === 0).slice(0, 5),
      );
      setCities((prev) =>
        prev.find((c) => c.name === w.name) ? prev : [...prev, w],
      );
      animateIn();
    } catch {
      Alert.alert(
        "Ciudad no encontrada",
        "Verifica el nombre e intenta de nuevo.",
      );
    } finally {
      setLoading(false);
    }
  };

  const getLocation = async () => {
    setLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLoading(false);
        return;
      }
      const loc = await Location.getCurrentPositionAsync({});
      const { data: w } = await axios.get(
        "https://api.openweathermap.org/data/2.5/weather",
        {
          params: {
            lat: loc.coords.latitude,
            lon: loc.coords.longitude,
            appid: API_KEY,
            units: "metric",
            lang: "es",
          },
        },
      );
      setCity(w.name);
      fetchWeather(w.name);
    } catch {
      Alert.alert("Error al obtener ubicación");
      setLoading(false);
    }
  };

  // ── PANTALLA CIUDADES ──────────────────────────────────────────────────────
  if (showCities) {
    return (
      <View style={{ flex: 1, backgroundColor: "#090e1a" }}>
        <StatusBar barStyle="light-content" />
        <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 60 }}>
          <TouchableOpacity
            onPress={() => setShowCities(false)}
            style={{ marginBottom: 24 }}
          >
            <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 15 }}>
              ← Volver
            </Text>
          </TouchableOpacity>
          <Text
            style={{
              color: "#fff",
              fontSize: 30,
              fontWeight: "800",
              marginBottom: 6,
            }}
          >
            Mis ciudades
          </Text>
          <Text
            style={{
              color: "rgba(255,255,255,0.4)",
              fontSize: 14,
              marginBottom: 20,
            }}
          >
            {cities.length} ciudad{cities.length !== 1 ? "es" : ""} guardada
            {cities.length !== 1 ? "s" : ""}
          </Text>
          <View
            style={{
              flexDirection: "row",
              backgroundColor: "rgba(255,255,255,0.08)",
              borderRadius: 16,
              paddingHorizontal: 16,
              paddingVertical: 12,
              marginBottom: 24,
              alignItems: "center",
              borderWidth: 1,
              borderColor: "rgba(255,255,255,0.1)",
            }}
          >
            <Text
              style={{
                color: "rgba(255,255,255,0.4)",
                marginRight: 10,
                fontSize: 16,
              }}
            >
              🔍
            </Text>
            <TextInput
              placeholder="Buscar ciudad..."
              placeholderTextColor="rgba(255,255,255,0.3)"
              style={{ flex: 1, color: "#fff", fontSize: 15 }}
              value={city}
              onChangeText={setCity}
              onSubmitEditing={() => {
                fetchWeather(city);
                setShowCities(false);
              }}
            />
          </View>
          {cities.map((c, i) => (
            <TouchableOpacity
              key={i}
              onPress={() => {
                fetchWeather(c.name);
                setShowCities(false);
              }}
              style={{ marginBottom: 12 }}
            >
              <LinearGradient
                colors={
                  (THEMES[c.weather[0].main] || THEMES.Default).colors as [
                    string,
                    string,
                    string,
                  ]
                }
                style={{
                  borderRadius: 24,
                  padding: 22,
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <View>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                      marginBottom: 6,
                    }}
                  >
                    <Text
                      style={{ color: "#fff", fontSize: 20, fontWeight: "700" }}
                    >
                      {c.name}
                    </Text>
                    {i === 0 && (
                      <View
                        style={{
                          backgroundColor: "rgba(255,255,255,0.25)",
                          borderRadius: 8,
                          paddingHorizontal: 8,
                          paddingVertical: 2,
                        }}
                      >
                        <Text
                          style={{
                            color: "#fff",
                            fontSize: 10,
                            fontWeight: "600",
                          }}
                        >
                          MI UBICACIÓN
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text
                    style={{
                      color: "rgba(255,255,255,0.7)",
                      fontSize: 13,
                      textTransform: "capitalize",
                    }}
                  >
                    {c.weather[0].description}
                  </Text>
                  <Text
                    style={{
                      color: "rgba(255,255,255,0.5)",
                      fontSize: 12,
                      marginTop: 4,
                    }}
                  >
                    ↑{convertTemp(c.main.temp_max || c.main.temp)} ↓
                    {convertTemp(c.main.temp_min || c.main.temp)}
                  </Text>
                </View>
                <Text
                  style={{ color: "#fff", fontSize: 52, fontWeight: "200" }}
                >
                  {convertTemp(c.main.temp)}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          ))}
          {cities.length === 0 && (
            <View style={{ alignItems: "center", marginTop: 80 }}>
              <Text style={{ fontSize: 60 }}>🏙️</Text>
              <Text
                style={{
                  color: "rgba(255,255,255,0.4)",
                  marginTop: 16,
                  fontSize: 16,
                  textAlign: "center",
                }}
              >
                Aún no tienes ciudades guardadas.{"\n"}Busca una para empezar.
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    );
  }

  // ── PANTALLA PRINCIPAL ─────────────────────────────────────────────────────
  return (
    <LinearGradient
      colors={theme.colors as [string, string, string]}
      style={{ flex: 1 }}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
    >
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={{ paddingBottom: 60 }}>
        {/* ── Top bar ── */}
        <View style={s.topBar}>
          <TouchableOpacity onPress={getLocation} style={s.iconBtn}>
            <Text style={{ fontSize: 18 }}>📍</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setSearching(!searching)}
            style={s.iconBtn}
          >
            <Text style={{ fontSize: 18 }}>🔍</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setIsCelsius(!isCelsius)}
            style={s.iconBtn}
          >
            <Text style={{ color: "#fff", fontSize: 13, fontWeight: "800" }}>
              {isCelsius ? "°C" : "°F"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setShowCities(true)}
            style={s.iconBtn}
          >
            <Text style={{ fontSize: 18 }}>☰</Text>
          </TouchableOpacity>
        </View>

        {/* ── Búsqueda ── */}
        {searching && (
          <View style={s.searchRow}>
            <TextInput
              style={s.searchInput}
              placeholder="Buscar ciudad..."
              placeholderTextColor="rgba(255,255,255,0.4)"
              value={city}
              onChangeText={setCity}
              onSubmitEditing={() => fetchWeather(city)}
              autoFocus
            />
            <TouchableOpacity
              style={s.searchBtn}
              onPress={() => fetchWeather(city)}
            >
              <Text style={{ color: "#fff", fontWeight: "700", fontSize: 18 }}>
                →
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── Loading ── */}
        {loading && (
          <View style={{ alignItems: "center", marginTop: 140 }}>
            <ActivityIndicator size="large" color="#fff" />
            <Text
              style={{
                color: "rgba(255,255,255,0.6)",
                marginTop: 16,
                fontSize: 15,
              }}
            >
              Obteniendo clima...
            </Text>
          </View>
        )}

        {/* ── PANTALLA DE INICIO ── */}
        {!weather && !loading && (
          <View style={s.splash}>
            {/* Círculos decorativos */}
            <View style={s.circle1} />
            <View style={s.circle2} />
            <View style={s.circle3} />

            <View style={s.splashContent}>
              <Text style={s.splashEmoji}>🌤️</Text>
              <Text style={s.splashTitle}>WeatherApp</Text>
              <Text style={s.splashSub}>Tu clima, siempre contigo</Text>

              <View style={s.divider} />

              <TouchableOpacity style={s.splashBtn} onPress={getLocation}>
                <LinearGradient
                  colors={["rgba(255,255,255,0.25)", "rgba(255,255,255,0.1)"]}
                  style={s.splashBtnGrad}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Text style={{ fontSize: 22 }}>📍</Text>
                  <View style={{ marginLeft: 12 }}>
                    <Text
                      style={{ color: "#fff", fontSize: 16, fontWeight: "700" }}
                    >
                      Usar mi ubicación
                    </Text>
                    <Text
                      style={{ color: "rgba(255,255,255,0.6)", fontSize: 12 }}
                    >
                      Detectar automáticamente
                    </Text>
                  </View>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                style={s.splashBtn}
                onPress={() => setSearching(true)}
              >
                <LinearGradient
                  colors={["rgba(255,255,255,0.15)", "rgba(255,255,255,0.05)"]}
                  style={s.splashBtnGrad}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Text style={{ fontSize: 22 }}>🔍</Text>
                  <View style={{ marginLeft: 12 }}>
                    <Text
                      style={{ color: "#fff", fontSize: 16, fontWeight: "700" }}
                    >
                      Buscar ciudad
                    </Text>
                    <Text
                      style={{ color: "rgba(255,255,255,0.6)", fontSize: 12 }}
                    >
                      Escribe el nombre
                    </Text>
                  </View>
                </LinearGradient>
              </TouchableOpacity>

              <Text style={s.splashHint}>
                🌍 Más de 200,000 ciudades disponibles
              </Text>
            </View>
          </View>
        )}

        {/* ── RESULTADO ── */}
        {weather && !loading && (
          <Animated.View
            style={{
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }}
          >
            {/* Hero */}
            <View style={s.hero}>
              <Text style={s.heroCity}>
                {weather.name}, {weather.sys.country}
              </Text>
              <Text style={s.heroEmoji}>{theme.icon}</Text>
              <Text style={s.heroTemp}>{convertTemp(weather.main.temp)}</Text>
              <View
                style={[
                  s.condBadge,
                  { backgroundColor: "rgba(255,255,255,0.18)" },
                ]}
              >
                <Text style={s.condText}>{weather.weather[0].description}</Text>
              </View>
              <Text style={s.heroMinMax}>
                ↑ {convertTemp(weather.main.temp_max || weather.main.temp)} ↓{" "}
                {convertTemp(weather.main.temp_min || weather.main.temp)}
              </Text>
            </View>

            {/* Pronóstico por horas */}
            <View style={s.card}>
              <Text style={s.cardTitle}>⏱ PRONÓSTICO POR HORAS</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View
                  style={{ flexDirection: "row", gap: 28, paddingVertical: 6 }}
                >
                  {hourly.map((h, i) => (
                    <View key={i} style={{ alignItems: "center", gap: 6 }}>
                      <Text style={s.hourTime}>
                        {i === 0 ? "Ahora" : formatHour(h.dt)}
                      </Text>
                      <Text style={{ fontSize: 26 }}>
                        {getEmoji(h.weather[0].main)}
                      </Text>
                      <Text style={s.hourTemp}>{convertTemp(h.main.temp)}</Text>
                      <Text style={s.hourWind}>
                        💨 {Math.round(h.wind.speed * 3.6)}
                      </Text>
                    </View>
                  ))}
                </View>
              </ScrollView>
            </View>

            {/* Widgets */}
            <View style={s.grid}>
              {[
                {
                  icon: "💧",
                  label: "Humedad",
                  value: `${weather.main.humidity}%`,
                  bar: weather.main.humidity,
                  barColor: "#64B5F6",
                },
                {
                  icon: "🌡️",
                  label: "Sensación",
                  value: convertTemp(weather.main.feels_like),
                  bar: null,
                  barColor: "",
                },
                {
                  icon: "💨",
                  label: "Viento",
                  value: `${Math.round(weather.wind.speed * 3.6)} km/h`,
                  bar: null,
                  barColor: "",
                },
                {
                  icon: "🌬️",
                  label: "Presión",
                  value: `${weather.main.pressure} mb`,
                  bar: Math.min((weather.main.pressure / 1050) * 100, 100),
                  barColor: "#80CBC4",
                },
                {
                  icon: "🌅",
                  label: "Amanecer",
                  value: formatTime(weather.sys.sunrise),
                  bar: null,
                  barColor: "",
                },
                {
                  icon: "🌇",
                  label: "Anochecer",
                  value: formatTime(weather.sys.sunset),
                  bar: null,
                  barColor: "",
                },
              ].map((w, i) => (
                <View key={i} style={s.widget}>
                  <Text style={s.widgetIcon}>{w.icon}</Text>
                  <Text style={s.widgetLabel}>{w.label}</Text>
                  <Text style={s.widgetValue}>{w.value}</Text>
                  {w.bar !== null && (
                    <View style={s.barBg}>
                      <View
                        style={[
                          s.barFill,
                          { width: `${w.bar}%`, backgroundColor: w.barColor },
                        ]}
                      />
                    </View>
                  )}
                </View>
              ))}
            </View>

            {/* Pronóstico 5 días */}
            <View style={s.card}>
              <Text style={s.cardTitle}>📅 PRÓXIMOS 5 DÍAS</Text>
              {forecast.map((item, i) => (
                <View key={i} style={s.forecastRow}>
                  <Text style={s.forecastDay}>
                    {i === 0 ? "Hoy" : formatDay(item.dt_txt)}
                  </Text>
                  <Text style={{ fontSize: 22, width: 32 }}>
                    {getEmoji(item.weather[0].main)}
                  </Text>
                  <View style={{ flex: 1, marginHorizontal: 14 }}>
                    <View style={s.barBg}>
                      <View
                        style={[
                          s.barFill,
                          { width: "65%", backgroundColor: "#FDA44F" },
                        ]}
                      />
                    </View>
                  </View>
                  <Text style={s.forecastMin}>
                    {convertTemp(item.main.temp_min || item.main.temp)}
                  </Text>
                  <Text style={s.forecastMax}>
                    {convertTemp(item.main.temp_max || item.main.temp)}
                  </Text>
                </View>
              ))}
            </View>
          </Animated.View>
        )}
      </ScrollView>
    </LinearGradient>
  );
}

const GLASS = {
  backgroundColor: "rgba(255,255,255,0.1)",
  borderRadius: 20,
  borderWidth: 1,
  borderColor: "rgba(255,255,255,0.15)",
};

const s = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    paddingTop: 54,
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  iconBtn: {
    ...GLASS,
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
  },
  searchRow: {
    flexDirection: "row",
    gap: 10,
    marginHorizontal: 20,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    ...GLASS,
    paddingHorizontal: 18,
    paddingVertical: 13,
    color: "#fff",
    fontSize: 15,
    borderRadius: 16,
  },
  searchBtn: {
    ...GLASS,
    width: 50,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
  },

  // Splash
  splash: {
    minHeight: height - 120,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  circle1: {
    position: "absolute",
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: "rgba(255,255,255,0.04)",
    top: -60,
    right: -80,
  },
  circle2: {
    position: "absolute",
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(255,255,255,0.06)",
    bottom: 40,
    left: -60,
  },
  circle3: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(255,255,255,0.05)",
    top: 100,
    left: 30,
  },
  splashContent: {
    alignItems: "center",
    paddingHorizontal: 32,
    width: "100%",
    zIndex: 10,
  },
  splashEmoji: { fontSize: 90, marginBottom: 16 },
  splashTitle: {
    color: "#fff",
    fontSize: 36,
    fontWeight: "800",
    letterSpacing: 1,
  },
  splashSub: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 16,
    marginTop: 6,
    marginBottom: 32,
  },
  divider: {
    width: 40,
    height: 3,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 2,
    marginBottom: 32,
  },
  splashBtn: {
    width: "100%",
    marginBottom: 12,
    borderRadius: 20,
    overflow: "hidden",
  },
  splashBtnGrad: {
    flexDirection: "row",
    alignItems: "center",
    padding: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    borderRadius: 20,
  },
  splashHint: { color: "rgba(255,255,255,0.35)", fontSize: 13, marginTop: 24 },

  // Hero
  hero: { alignItems: "center", paddingVertical: 20, paddingHorizontal: 20 },
  heroCity: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 20,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  heroEmoji: { fontSize: 80, marginVertical: 10 },
  heroTemp: { color: "#fff", fontSize: 92, fontWeight: "200", lineHeight: 100 },
  condBadge: {
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
    marginTop: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  condText: {
    color: "#fff",
    fontSize: 16,
    textTransform: "capitalize",
    fontWeight: "500",
  },
  heroMinMax: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 15,
    marginTop: 10,
    letterSpacing: 2,
  },

  // Cards
  card: {
    ...GLASS,
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 20,
    borderRadius: 24,
  },
  cardTitle: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.8,
    marginBottom: 16,
  },
  hourTime: { color: "rgba(255,255,255,0.6)", fontSize: 12 },
  hourTemp: { color: "#fff", fontSize: 16, fontWeight: "600" },
  hourWind: { color: "rgba(255,255,255,0.45)", fontSize: 11 },

  // Widgets
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: 16,
    gap: 10,
    marginBottom: 12,
  },
  widget: { ...GLASS, padding: 18, width: (width - 42) / 2, borderRadius: 22 },
  widgetIcon: { fontSize: 24, marginBottom: 8 },
  widgetLabel: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1,
    marginBottom: 4,
  },
  widgetValue: { color: "#fff", fontSize: 24, fontWeight: "600" },
  barBg: {
    width: "100%",
    height: 4,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 2,
    marginTop: 12,
  },
  barFill: { height: 4, borderRadius: 2 },

  // Forecast
  forecastRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.07)",
  },
  forecastDay: {
    color: "#fff",
    fontSize: 14,
    width: 80,
    textTransform: "capitalize",
  },
  forecastMin: {
    color: "rgba(255,255,255,0.45)",
    fontSize: 14,
    width: 36,
    textAlign: "right",
  },
  forecastMax: {
    color: "#fff",
    fontSize: 14,
    width: 36,
    textAlign: "right",
    fontWeight: "700",
  },
});
