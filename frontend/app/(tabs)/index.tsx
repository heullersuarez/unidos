import React, { useEffect, useState } from 'react';
import { ScrollView, View, Text, RefreshControl, Image } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useApp } from '@/contexts/AppContext';
import { getBirthdaysThisWeek } from '@/utils/birthdays';
import { Birthday } from '@/types';
import Colors from '@/constants/Colors';
import RankingCard from '@/components/RankingCard';
import BirthdayCard from '@/components/BirthdayCard';
import QuizCard from '@/components/QuizCard';
import { SkeletonRankingCard, SkeletonBirthdayCard, SkeletonQuizCard } from '@/components/Skeleton';
import { displayName } from '@/helpers/player';

export default function FeedScreen() {
  const { user, ranking, players, refreshData } = useApp();
  const [birthdays, setBirthdays] = useState<Birthday[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const weeklyBirthdays = getBirthdaysThisWeek(players);
    setBirthdays(weeklyBirthdays);
    
    // Simular carregamento inicial
    if (players.length > 0) {
      setIsLoading(false);
    }
  }, [players]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshData();
    setRefreshing(false);
  };

  const currentPlayer = players.find((p) => p.id === user?.id);
  const greetingName = currentPlayer
    ? displayName(currentPlayer).split(' ')[0]
    : user?.fullName?.split(' ')[0] ?? '';

  return (
    <>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        <View style={{
          paddingTop: 60,
          paddingHorizontal: 16,
          paddingBottom: 16,
          backgroundColor: Colors.surface,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <View>
            <Text style={{
              fontSize: 24,
              fontWeight: 'bold',
              color: Colors.text,
              marginBottom: 4,
            }}>
              Unidos FC
            </Text>
            <Text style={{
              fontSize: 16,
              color: Colors.textSecondary,
            }}>
              Olá, {greetingName}!
            </Text>
          </View>
          <Image
            source={require('@/assets/images/logo.png')}
            style={{ width: 50, height: 50, resizeMode: 'contain' }}
          />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 100 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[Colors.primary]}
              tintColor={Colors.primary}
            />
          }
        >
          <View style={{ paddingTop: 16 }}>
            {isLoading ? (
              <>
                <SkeletonRankingCard style={{ marginHorizontal: 16, marginBottom: 16 }} />
                <SkeletonRankingCard style={{ marginHorizontal: 16, marginBottom: 16 }} />
                <SkeletonRankingCard style={{ marginHorizontal: 16, marginBottom: 16 }} />
                <SkeletonBirthdayCard style={{ marginHorizontal: 16, marginBottom: 16 }} />
                <SkeletonQuizCard style={{ marginHorizontal: 16, marginBottom: 16 }} />
              </>
            ) : (
              <>
                <RankingCard ranking={ranking} />
                <BirthdayCard birthdays={birthdays} />
                <QuizCard />
              </>
            )}
          </View>
        </ScrollView>
      </View>
    </>
  );
}
