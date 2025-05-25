import { useEffect } from 'react';
import { View, StyleSheet, Text, Animated } from 'react-native';
import { router } from 'expo-router';
import { Heart } from 'lucide-react-native';

export function SplashScreen() {
  const scaleAnim = new Animated.Value(1);
  const opacityAnim = new Animated.Value(1);

  useEffect(() => {
    const pulseAnimation = Animated.sequence([
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 1.2,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0.7,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]),
    ]);

    Animated.loop(pulseAnimation, { iterations: 2 }).start();

    const timer = setTimeout(() => {
      router.replace('/login');
    }, 4000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.iconContainer,
          {
            transform: [{ scale: scaleAnim }],
            opacity: opacityAnim,
          },
        ]}>
        <Heart size={80} color="#E53E3E" />
      </Animated.View>
      <Text style={styles.title}>RedVital</Text>
      <Text style={styles.subtitle}>Donando vida</Text>

      <View style={styles.bottomContainer}>
        <View style={styles.logoContainer}>
          <View style={styles.logoCircle}>
            <Heart size={10} color="#E53E3E" />
          </View>
          <Text style={styles.bottomText}>InnovaVital Group</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#E53E3E',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    color: '#718096',
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 30,
    alignItems: 'center',
    flexDirection: 'row',
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E53E3E',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  bottomText: {
    fontSize: 16,
    color: '#718096',
  },
});