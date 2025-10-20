import React from 'react';
import { View, Text, Image, ScrollView } from 'react-native';
import { Birthday } from '@/types';
import { formatBirthdayDate } from '@/utils/birthdays';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import { Ionicons } from '@expo/vector-icons';

interface BirthdayCardProps {
  birthdays: Birthday[];
}

export default function BirthdayCard({ birthdays }: BirthdayCardProps) {
  if (birthdays.length === 0) {
    return (
      <Card style={{ marginHorizontal: 16, marginTop: 16 }}>
        <View style={{ alignItems: 'center', paddingVertical: 16 }}>
          <Ionicons name="gift-outline" size={32} color={Colors.textMuted} />
          <Text style={{
            fontSize: 16,
            color: Colors.textSecondary,
            textAlign: 'center',
            marginTop: 8,
          }}>
            Nenhum aniversário esta semana
          </Text>
        </View>
      </Card>
    );
  }

  return (
    <Card style={{ marginHorizontal: 16, marginTop: 16 }}>
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
      }}>
        <Ionicons name="gift" size={20} color={Colors.primary} style={{ marginRight: 8 }} />
        <Text style={{
          fontSize: 18,
          fontWeight: 'bold',
          color: Colors.text,
        }}>
          Aniversariantes da Semana
        </Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 8 }}
      >
        {birthdays.map((birthday) => (
          <View
            key={birthday.playerId}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: Colors.border,
            }}
          >
            <View style={{
              width: 50,
              height: 50,
              borderRadius: 25,
              backgroundColor: Colors.surface,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12,
              borderWidth: 2,
              borderColor: Colors.primary,
            }}>
              {birthday.player.profilePhoto ? (
                <Image
                  source={{ uri: birthday.player.profilePhoto }}
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 23,
                  }}
                />
              ) : (
                <Text style={{
                  fontSize: 18,
                  fontWeight: 'bold',
                  color: Colors.primary,
                }}>
                  {birthday.player.fullName.charAt(0).toUpperCase()}
                </Text>
              )}
            </View>

            <View style={{ flex: 1 }}>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: Colors.text,
                marginBottom: 2,
              }}>
                {birthday.player.fullName}
              </Text>
              <Text style={{
                fontSize: 14,
                color: Colors.textSecondary,
              }}>
                {formatBirthdayDate(birthday.birthDate)} • {birthday.age} {birthday.age === 1 ? 'ano' : 'anos'}
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={20}
              color={Colors.textMuted}
            />
          </View>
        ))}
      </ScrollView>
    </Card>
  );
}
