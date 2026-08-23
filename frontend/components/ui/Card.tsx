import React from 'react';
import { View, ViewStyle, LayoutChangeEvent } from 'react-native';
import Colors from '@/constants/Colors';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  padding?: number;
  onLayout?: (e: LayoutChangeEvent) => void;
}

export default function Card({ children, style, padding = 16, onLayout }: CardProps) {
  return (
    <View
      onLayout={onLayout}
      style={[
        {
          backgroundColor: Colors.card,
          borderRadius: 16,
          padding,
          shadowColor: '#000',
          shadowOffset: {
            width: 0,
            height: 2,
          },
          shadowOpacity: 0.25,
          shadowRadius: 3.84,
          elevation: 5,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
