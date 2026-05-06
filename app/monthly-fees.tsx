import React, { useState, useMemo, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, FlatList, Animated } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { router } from 'expo-router';
import Colors from '@/constants/Colors';
import { displayName } from '@/helpers/player';
import MonthlyPaymentDialog from '@/components/MonthlyPaymentDialog';
import { SkeletonListItem, Skeleton } from '@/components/Skeleton';

type Category = 'novos' | 'veteranos';

interface MonthStats {
  month: string;
  year: number;
  paid: number;
  pending: number;
  overdue: number;
  payments: PaymentWithPlayer[];
}

interface PaymentWithPlayer {
  id: string;
  playerId: string;
  playerName: string;
  month: string;
  year: number;
  amount: number;
  paid: boolean;
  paidAt?: string;
}

export default function MonthlyFeesScreen() {
  const { players, monthlyPayments, suspensions, updateMonthlyPayment, refreshData } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<Category>('novos');
  const [expandedMonth, setExpandedMonth] = useState<string | null>(null);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<PaymentWithPlayer | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const successOpacity = useRef(new Animated.Value(0)).current;

  const showSuccess = (message: string) => {
    setSuccessMessage(message);
    successOpacity.setValue(1);
    Animated.sequence([
      Animated.delay(1500),
      Animated.timing(successOpacity, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start(() => setSuccessMessage(null));
  };

  React.useEffect(() => {
    if (players.length >= 0) {
      setIsLoading(false);
    }
  }, [players]);

  // Processar dados de mensalidades por categoria
  const monthlyData = useMemo(() => {
    const suspendedPlayerIds = new Set(suspensions.map(s => s.playerId));
    const activePlayers = players.filter(
      p => p.category === selectedCategory && !suspendedPlayerIds.has(p.id)
    );
    
    // Agrupar pagamentos por mês/ano
    const paymentsByMonth = new Map<string, PaymentWithPlayer[]>();
    
    monthlyPayments.forEach(payment => {
      const player = activePlayers.find(p => p.id === payment.playerId);
      if (!player) return;
      
      const key = `${payment.year}-${payment.month}`;
      const paymentWithPlayer: PaymentWithPlayer = {
        ...payment,
        playerName: displayName(player),
      };
      
      if (!paymentsByMonth.has(key)) {
        paymentsByMonth.set(key, []);
      }
      paymentsByMonth.get(key)?.push(paymentWithPlayer);
    });

    // Criar estatísticas por mês
    const monthStats: MonthStats[] = [];
    const currentDate = new Date();
    
    paymentsByMonth.forEach((payments, key) => {
      const [year, month] = key.split('-');
      const monthDate = new Date(parseInt(year), parseInt(month) - 1);
      const baseline = new Date(currentDate.getFullYear(), currentDate.getMonth());
      const paidPayments = payments
        .filter(p => p.paid)
        .sort((a,b) => {
          const dateA = a.paidAt ? new Date(a.paidAt).getTime() : 0;
          const dateB = b.paidAt ? new Date(b.paidAt).getTime() : 0;
          return dateB - dateA; // recentes primeiro
        });
      const overduePayments = payments
        .filter(p => !p.paid && monthDate < baseline)
        .sort((a,b) => a.playerName.localeCompare(b.playerName));
      const pendingPayments = payments
        .filter(p => !p.paid && monthDate >= baseline)
        .sort((a,b) => a.playerName.localeCompare(b.playerName));
      monthStats.push({
        month,
        year: parseInt(year),
        paid: paidPayments.length,
        pending: pendingPayments.length,
        overdue: overduePayments.length,
        payments: [...overduePayments, ...pendingPayments, ...paidPayments],
      });
    });

    // Ordenar por data (mais recente primeiro)
    return monthStats.sort((a, b) => {
      if (a.year !== b.year) return b.year - a.year;
      return parseInt(b.month) - parseInt(a.month);
    });
  }, [players, monthlyPayments, selectedCategory, suspensions]);

  const handlePaymentPress = (payment: PaymentWithPlayer) => {
    if (payment.paid) return; // Não abrir dialog se já está pago
    setSelectedPayment(payment);
    setDialogVisible(true);
  };

  const handleConfirmPayment = async () => {
    if (!selectedPayment) return;

    try {
      const updateData: any = {
        paid: true,
        paidAt: new Date().toISOString(),
      };
      await updateMonthlyPayment(selectedPayment.id, updateData);
      await refreshData();
      setDialogVisible(false);
      const name = selectedPayment.playerName;
      setSelectedPayment(null);
      showSuccess(`Pagamento de ${name} confirmado!`);
    } catch (error) {
      console.error('Error confirming payment:', error);
      alert('Erro ao confirmar pagamento. Tente novamente.');
    }
  };

  const toggleMonth = (key: string) => {
    setExpandedMonth(expandedMonth === key ? null : key);
  };

  const monthNames: { [key: string]: string } = {
    '01': 'Janeiro',
    '02': 'Fevereiro',
    '03': 'Março',
    '04': 'Abril',
    '05': 'Maio',
    '06': 'Junho',
    '07': 'Julho',
    '08': 'Agosto',
    '09': 'Setembro',
    '10': 'Outubro',
    '11': 'Novembro',
    '12': 'Dezembro',
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const renderMonthAccordion = ({ item: monthStat }: { item: MonthStats }) => {
    const key = `${monthStat.year}-${monthStat.month}`;
    const isExpanded = expandedMonth === key;
    const currentDate = new Date();
    const monthDate = new Date(monthStat.year, parseInt(monthStat.month) - 1);
    const isCurrentOrFuture = monthDate >= new Date(currentDate.getFullYear(), currentDate.getMonth());

    return (
      <View style={{ marginBottom: 12 }}>
        <TouchableOpacity
          onPress={() => toggleMonth(key)}
          style={{
            backgroundColor: Colors.surface,
            borderRadius: 12,
            padding: 16,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text, marginBottom: 8 }}>
                {monthNames[monthStat.month]} {monthStat.year}
              </Text>
              <View style={{ flexDirection: 'row', gap: 16 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.success }} />
                  <Text style={{ fontSize: 14, color: Colors.textSecondary }}>
                    {monthStat.paid} {monthStat.paid === 1 ? 'pago' : 'pagos'}
                  </Text>
                </View>
                {monthStat.pending > 0 && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.warning }} />
                    <Text style={{ fontSize: 14, color: Colors.textSecondary }}>
                      {monthStat.pending} {monthStat.pending === 1 ? 'pendente' : 'pendentes'}
                    </Text>
                  </View>
                )}
                {monthStat.overdue > 0 && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.error }} />
                    <Text style={{ fontSize: 14, color: Colors.textSecondary }}>
                      {monthStat.overdue} {monthStat.overdue === 1 ? 'atrasado' : 'atrasados'}
                    </Text>
                  </View>
                )}
              </View>
            </View>
            <Ionicons
              name={isExpanded ? 'chevron-up' : 'chevron-down'}
              size={24}
              color={Colors.text}
            />
          </View>
        </TouchableOpacity>

        {isExpanded && (
          <View style={{ marginTop: 8, gap: 8 }}>
            {monthStat.payments.map((payment) => {
              const isOverdue = !payment.paid && !isCurrentOrFuture;
              const statusColor = payment.paid ? Colors.success : isOverdue ? Colors.error : Colors.warning;
              const statusText = payment.paid ? 'Pago' : isOverdue ? 'Atrasado' : 'Pendente';

              return (
                <TouchableOpacity
                  key={payment.id}
                  onPress={() => handlePaymentPress(payment)}
                  disabled={payment.paid}
                  style={{
                    backgroundColor: Colors.surface,
                    borderRadius: 8,
                    padding: 12,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderLeftWidth: 4,
                    borderLeftColor: statusColor,
                    opacity: payment.paid ? 0.7 : 1,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: Colors.text }}>
                      {payment.playerName}
                    </Text>
                    <Text style={{ fontSize: 14, color: Colors.textSecondary, marginTop: 2 }}>
                      {formatCurrency(payment.amount)}
                    </Text>
                    {payment.paid && payment.paidAt && (
                      <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 2 }}>
                        Pago em {new Date(payment.paidAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </Text>
                    )}
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{
                      backgroundColor: statusColor + '20',
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 6,
                    }}>
                      <Text style={{ fontSize: 12, color: statusColor, fontWeight: '600' }}>
                        {statusText}
                      </Text>
                    </View>
                    {!payment.paid && (
                      <Ionicons name="checkmark-circle-outline" size={24} color={Colors.textSecondary} />
                    )}
                    {payment.paid && (
                      <Ionicons name="checkmark-circle" size={24} color={Colors.success} />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>
    );
  };

  return (
    <>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        {/* Header */}
        <View style={{
          paddingTop: 60,
          paddingHorizontal: 16,
          paddingBottom: 16,
          backgroundColor: Colors.background,
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={{ marginRight: 16 }}
            >
              <Ionicons name="arrow-back" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={{
              fontSize: 28,
              fontWeight: 'bold',
              color: Colors.text,
            }}>
              Mensalidades
            </Text>
          </View>

          {/* Tabs */}
          <View style={{
            flexDirection: 'row',
            backgroundColor: Colors.surface,
            borderRadius: 12,
            padding: 4,
          }}>
            <TouchableOpacity
              onPress={() => setSelectedCategory('novos')}
              style={{
                flex: 1,
                paddingVertical: 12,
                borderRadius: 8,
                backgroundColor: selectedCategory === 'novos' ? Colors.primary : 'transparent',
                alignItems: 'center',
              }}
            >
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: selectedCategory === 'novos' ? '#FFFFFF' : Colors.textSecondary,
              }}>
                +Novos
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setSelectedCategory('veteranos')}
              style={{
                flex: 1,
                paddingVertical: 12,
                borderRadius: 8,
                backgroundColor: selectedCategory === 'veteranos' ? Colors.primary : 'transparent',
                alignItems: 'center',
              }}
            >
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: selectedCategory === 'veteranos' ? '#FFFFFF' : Colors.textSecondary,
              }}>
                Veteranos
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Content */}
        {isLoading ? (
          <ScrollView
            contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
            showsVerticalScrollIndicator={false}
          >
            <View style={{ gap: 12 }}>
              <Skeleton width={200} height={24} style={{ marginBottom: 8 }} />
              <SkeletonListItem />
              <SkeletonListItem />
              <SkeletonListItem />
              <Skeleton width={200} height={24} style={{ marginTop: 16, marginBottom: 8 }} />
              <SkeletonListItem />
              <SkeletonListItem />
              <SkeletonListItem />
            </View>
          </ScrollView>
        ) : (
        <FlatList
          data={monthlyData}
          renderItem={renderMonthAccordion}
          keyExtractor={(item) => `${item.year}-${item.month}`}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 40 }}>
              <Ionicons name="document-text-outline" size={64} color={Colors.textSecondary} />
              <Text style={{ fontSize: 16, color: Colors.textSecondary, marginTop: 16 }}>
                Nenhuma mensalidade encontrada
              </Text>
            </View>
          }
        />
        )}
      </View>

      {/* Payment Dialog */}
      {selectedPayment && (
        <MonthlyPaymentDialog
          visible={dialogVisible}
          playerName={selectedPayment.playerName}
            month={selectedPayment.month}
          year={selectedPayment.year}
          amount={selectedPayment.amount}
          onConfirm={handleConfirmPayment}
          onCancel={() => {
            setDialogVisible(false);
            setSelectedPayment(null);
          }}
        />
      )}

      {/* Success Toast */}
      {successMessage && (
        <Animated.View
          style={{
            position: 'absolute',
            bottom: 32,
            left: 16,
            right: 16,
            backgroundColor: Colors.success,
            borderRadius: 12,
            paddingVertical: 14,
            paddingHorizontal: 20,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            opacity: successOpacity,
          }}
        >
          <Ionicons name="checkmark-circle" size={22} color="#fff" />
          <Text style={{ color: '#fff', fontSize: 15, fontWeight: '600', flex: 1 }}>
            {successMessage}
          </Text>
        </Animated.View>
      )}
    </>
  );
}
