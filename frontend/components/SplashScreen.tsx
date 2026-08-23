import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing, Image } from 'react-native';

export const SPLASH_ANIMATION_MS = 1800;

interface SplashScreenProps {
  sponsors?: {
    master?: string | null;
    diamante?: string | null;
    platina?: string | null;
    ouro?: string | null;
    prata?: string | null;
    bronze?: string | null;
  };
}

export default function SplashScreen({ sponsors = {} }: SplashScreenProps) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.94)).current;
  const slideAnim = useRef(new Animated.Value(18)).current;

  useEffect(() => {
    const animation = Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1500,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: SPLASH_ANIMATION_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: SPLASH_ANIMATION_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    animation.start();

    return () => {
      animation.stop();
    };
  }, [fadeAnim, scaleAnim, slideAnim]);

  const bottomSponsors = [sponsors.platina, sponsors.ouro, sponsors.prata, sponsors.bronze];
  const hasBottom = bottomSponsors.some(Boolean);

  return (
    <View style={{
      flex: 1,
      backgroundColor: '#0F0F0F',
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      {/* Patrocinador master — próximo à borda superior */}
      <Animated.View style={{
        position: 'absolute',
        top: 120,
        left: 0,
        right: 0,
        alignItems: 'center',
        opacity: fadeAnim,
      }}>
        {sponsors.master ? (
          <Image
            source={{ uri: sponsors.master }}
            style={{ width: 300, height: 130 }}
            resizeMode="contain"
          />
        ) : null}
      </Animated.View>

      {/* Logo centralizado */}
      <Animated.View
        style={{
          opacity: fadeAnim,
          transform: [
            { scale: scaleAnim },
            { translateY: slideAnim },
          ],
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Image
          source={require('@/assets/images/logo.png')}
          style={{ width: 84, height: 84 }}
          resizeMode="contain"
        />
      </Animated.View>

      {/* Grid 2x2 (platina, ouro, prata, bronze) + diamante — parte inferior */}
      {(hasBottom || sponsors.diamante) && (
        <Animated.View style={{
          position: 'absolute',
          bottom: 60,
          left: 0,
          right: 0,
          alignItems: 'center',
          opacity: fadeAnim,
        }}>
          {/* Diamante — acima do grid, separado */}
          {sponsors.diamante ? (
            <Image
              source={{ uri: sponsors.diamante }}
              style={{ width: 150, height: 60, marginBottom: 28 }}
              resizeMode="contain"
            />
          ) : null}
          <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: 16 }}>
            {sponsors.platina ? (
              <Image
                source={{ uri: sponsors.platina }}
                style={{ width: 110, height: 55, marginHorizontal: 16 }}
                resizeMode="contain"
              />
            ) : <View style={{ width: 110, marginHorizontal: 16 }} />}
            {sponsors.ouro ? (
              <Image
                source={{ uri: sponsors.ouro }}
                style={{ width: 110, height: 55, marginHorizontal: 16 }}
                resizeMode="contain"
              />
            ) : <View style={{ width: 110, marginHorizontal: 16 }} />}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
            {sponsors.prata ? (
              <Image
                source={{ uri: sponsors.prata }}
                style={{ width: 110, height: 55, marginHorizontal: 16 }}
                resizeMode="contain"
              />
            ) : <View style={{ width: 110, marginHorizontal: 16 }} />}
            {sponsors.bronze ? (
              <Image
                source={{ uri: sponsors.bronze }}
                style={{ width: 110, height: 55, marginHorizontal: 16 }}
                resizeMode="contain"
              />
            ) : <View style={{ width: 110, marginHorizontal: 16 }} />}
          </View>
        </Animated.View>
      )}
    </View>
  );
}

