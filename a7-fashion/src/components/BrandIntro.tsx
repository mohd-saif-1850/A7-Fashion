
import { useEffect, useRef } from "react";
import {
  Animated,
  Image,
  StyleSheet,
  Text,
  View,
} from "react-native";

interface BrandIntroProps {
  onFinish: () => void;
}

export default function BrandIntro({ onFinish }: BrandIntroProps) {
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.75)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslate = useRef(new Animated.Value(18)).current;
  const taglineOpacity = useRef(new Animated.Value(0)).current;
  const screenOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const animation = Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 7,
          tension: 45,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(titleOpacity, {
          toValue: 1,
          duration: 550,
          useNativeDriver: true,
        }),
        Animated.timing(titleTranslate, {
          toValue: 0,
          duration: 550,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(taglineOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.delay(900),
      Animated.timing(screenOpacity, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]);

    animation.start(({ finished }) => {
      if (finished) {
        onFinish();
      }
    });

    return () => animation.stop();
  }, []);

  return (
    <Animated.View
      style={[styles.container, { opacity: screenOpacity }]}
    >
      <Animated.View
        style={[
          styles.brandContainer,
          {
            opacity: logoOpacity,
            transform: [{ scale: logoScale }],
          },
        ]}
      >
        <Image
          source={require("../../assets/images/logo.png")}
          style={styles.logo}
          resizeMode="contain"
        />
      </Animated.View>

      <Animated.Text
        style={[
          styles.brandName,
          {
            opacity: titleOpacity,
            transform: [{ translateY: titleTranslate }],
          },
        ]}
      >
        A7 FASHION
      </Animated.Text>

      <Animated.View
        style={[styles.taglineContainer, { opacity: taglineOpacity }]}
      >
        <View style={styles.line} />
        <Text style={styles.tagline}>DEFINE YOUR EVERYDAY STYLE</Text>
        <View style={styles.line} />
      </Animated.View>

      <View style={styles.bottom}>
        <Text style={styles.bottomText}>EST. A7 FASHION</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#F4F2ED",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 9999,
    elevation: 9999,
  },
  brandContainer: {
    width: 125,
    height: 125,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: "100%",
    height: "100%",
  },
  brandName: {
    color: "#20201E",
    fontSize: 27,
    fontWeight: "800",
    letterSpacing: 7,
    marginTop: 27,
  },
  taglineContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 17,
  },
  line: {
    width: 20,
    height: 1,
    backgroundColor: "#B9AE9B",
  },
  tagline: {
    color: "#77756F",
    fontSize: 8,
    fontWeight: "600",
    letterSpacing: 2,
  },
  bottom: {
    position: "absolute",
    bottom: 45,
  },
  bottomText: {
    color: "#A49D91",
    fontSize: 8,
    letterSpacing: 3,
    fontWeight: "600",
  },
});
