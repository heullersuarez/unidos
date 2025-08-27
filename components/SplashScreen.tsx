import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, Dimensions } from 'react-native';
import Colors from '@/constants/Colors';

const { width, height } = Dimensions.get('window');

export default function SplashScreen() {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(fadeAnim, {
        toValue: 0.8,
        duration: 1000,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim, slideAnim]);

  return (
    <View style={{
      flex: 1,
      backgroundColor: Colors.background,
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      <Animated.View
        style={{
          opacity: fadeAnim,
          transform: [
            { scale: scaleAnim },
            { translateY: slideAnim },
          ],
          alignItems: 'center',
        }}
      >
        <View style={{
          width: 120,
          height: 120,
          borderRadius: 60,
          backgroundColor: Colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 24,
          shadowColor: Colors.primary,
          shadowOffset: {
            width: 0,
            height: 0,
          },
          shadowOpacity: 0.3,
          shadowRadius: 20,
          elevation: 10,
        }}>
          <Text style={{
            fontSize: 48,
            fontWeight: 'bold',
            color: Colors.background,
          }}>
            U
          </Text>
        </View>

        <Text style={{
          fontSize: 32,
          fontWeight: 'bold',
          color: Colors.text,
          marginBottom: 8,
        }}>
          Unidos FC
        </Text>

        <Text style={{
          fontSize: 16,
          color: Colors.textSecondary,
          textAlign: 'center',
        }}>
          Gestão de Time de Futebol
        </Text>
      </Animated.View>
    </View>
  );
}
