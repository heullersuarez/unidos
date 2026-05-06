import React, { useState, useMemo, useEffect, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Dimensions, Alert, Animated, Modal } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons, Octicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, eachMonthOfInterval, startOfYear, endOfYear } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import Colors from '@/constants/Colors';
import { router } from 'expo-router';
import Dialog from '@/components/ui/Dialog';
import Svg, { Path, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';
import { displayName } from '@/helpers/player';
import { Skeleton, SkeletonFinancialCard } from '@/components/Skeleton';

type Period = 'monthly' | 'annual';

interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: 'income' | 'expense';
  date: string;
  category?: string;
  status?: 'pending' | 'finished';
  playerId?: string;
}

interface PendingMonthlyListItem {
  id: string;
  playerId: string;
  playerName: string;
  month: string;
  year: number;
  amount: number;
  paid: boolean;
  paidAt?: string;
  isOverdue: boolean;
}

interface ConfirmDialogState {
  visible: boolean;
  title: string;
  message: string;
  onConfirm?: () => Promise<void> | void;
}

export default function FinancialScreen() {
  const {
    user,
    players,
    financialTransactions = [],
    monthlyPayments = [],
    suspensions = [],
    settings,
    updateFinancialTransaction,
    updateMonthlyPayment,
    addMonthlyPayment,
    refreshData,
  } = useApp();
  const [period, setPeriod] = useState<Period>('monthly');
  const [showPendingDialog, setShowPendingDialog] = useState(false);
  const monthlyFeeAmount = settings.monthlyFeeAmount;
  const cardValues = settings.cardValues;
  const [isLoading, setIsLoading] = useState(false);
  const [processingKey, setProcessingKey] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const successOpacity = useRef(new Animated.Value(0)).current;
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>({
    visible: false,
    title: '',
    message: '',
  });

  const showSuccess = (message: string) => {
    setSuccessMessage(message);
    successOpacity.setValue(1);
    Animated.sequence([
      Animated.delay(1500),
      Animated.timing(successOpacity, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start(() => setSuccessMessage(null));
  };

  const closeConfirmDialog = () => {
    setConfirmDialog({ visible: false, title: '', message: '' });
  };

  const openConfirmDialog = (
    title: string,
    message: string,
    onConfirm: () => Promise<void> | void,
  ) => {
    setConfirmDialog({ visible: true, title, message, onConfirm });
  };

  const handleConfirmDialog = async () => {
    const action = confirmDialog.onConfirm;
    closeConfirmDialog();
    if (action) await action();
  };

  const confirmPendingTransaction = async (transaction: Transaction) => {
    try {
      setProcessingKey(`tx-${transaction.id}`);
      await updateFinancialTransaction(transaction.id, { status: 'finished' });
      await refreshData();
      showSuccess('Pendencia confirmada com sucesso!');
    } catch (error) {
      Alert.alert('Erro', 'Nao foi possivel confirmar a transacao pendente.');
    } finally {
      setProcessingKey(null);
    }
  };

  const confirmPendingMonthlyPayment = async (payment: PendingMonthlyListItem) => {
    try {
      setProcessingKey(`mp-${payment.id || `${payment.playerId}-${payment.year}-${payment.month}`}`);

      if (payment.id) {
        await updateMonthlyPayment(payment.id, { paid: true });
        await refreshData();
        showSuccess('Pendencia confirmada com sucesso!');
        return;
      }

      await addMonthlyPayment({
        playerId: payment.playerId,
        month: payment.month,
        year: payment.year,
        amount: payment.amount,
        paid: true,
      });
      await refreshData();
      showSuccess('Pendencia confirmada com sucesso!');
    } catch (error) {
      Alert.alert('Erro', 'Nao foi possivel confirmar o pagamento da mensalidade.');
    } finally {
      setProcessingKey(null);
    }
  };

  const requestConfirmTransaction = (transaction: Transaction) => {
    const verb = transaction.type === 'income' ? 'recebimento' : 'pagamento';
    openConfirmDialog(
      'Confirmar movimentacao',
      `Deseja confirmar o ${verb} de ${formatCurrency(getCurrentAmount(transaction))}?`,
      () => confirmPendingTransaction(transaction),
    );
  };

  const requestConfirmMonthlyPayment = (payment: PendingMonthlyListItem) => {
    openConfirmDialog(
      'Confirmar mensalidade',
      `Deseja confirmar a mensalidade de ${payment.playerName} (${payment.month}/${payment.year}) no valor de ${formatCurrency(payment.amount)}?`,
      () => confirmPendingMonthlyPayment(payment),
    );
  };

  // Helper para detectar tipo de cartão pela descrição
  const getCardTypeFromDescription = (description: string): 'yellow' | 'secondYellow' | 'red' | null => {
    if (typeof description !== 'string') return null;
    const desc = description.toLowerCase();
    if (desc.includes('segundo cartão amarelo') || desc.includes('segundo amarelo')) return 'secondYellow';
    if (desc.includes('cartão amarelo')) return 'yellow';
    if (desc.includes('cartão vermelho')) return 'red';
    return null;
  };

  // Helper para obter o valor atual de uma transação (usa valor configurado para cartões pendentes)
  const getCurrentAmount = (transaction: Transaction): number => {
    if (transaction.status === 'pending') {
      const cardType = getCardTypeFromDescription(transaction.description);
      if (cardType) {
        return cardValues[cardType];
      }
    }
    return transaction.amount;
  };

  const screenWidth = Dimensions.get('window').width;
  const chartWidth = screenWidth - 32;
  const chartHeight = 200;

  // Calcular dados financeiros
  const financialData = useMemo(() => {
    const now = new Date();
    const startDate = period === 'monthly' ? startOfMonth(now) : startOfYear(now);
    const endDate = period === 'monthly' ? endOfMonth(now) : endOfYear(now);

    // Filtrar transações do período
    const transactions = (financialTransactions as Transaction[]).filter(t => {
      const date = new Date(t.date);
      return date >= startDate && date <= endDate;
    });

    // Entradas: apenas finalizadas ou sem status (excluir pendentes)
    const income = transactions
      .filter(t => t.type === 'income' && (t.status !== 'pending'))
      .reduce((sum, t) => sum + t.amount, 0);

    // Saídas: apenas finalizadas ou sem status (excluir pendentes)
    const expenses = transactions
      .filter(t => t.type === 'expense' && (t.status !== 'pending'))
      .reduce((sum, t) => sum + t.amount, 0);

    const balance = income - expenses;

    // Calcular valor pendente: mensalidades não pagas + entradas pendentes - saídas pendentes
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    
    // Filtrar jogadores ativos (não suspensos)
    const suspendedPlayerIds = new Set(suspensions.map(s => s.playerId));
    const activePlayers = players.filter(p => !suspendedPlayerIds.has(p.id));
    
    // Criar mapa de pagamentos existentes
    const paymentsMap = new Map<string, typeof monthlyPayments[0]>();
    monthlyPayments.forEach(payment => {
      const key = `${payment.playerId}-${payment.year}-${payment.month}`;
      paymentsMap.set(key, payment);
    });
    
    // Calcular mensalidades pendentes (inclui atrasados) para todos os jogadores ativos
    let pendingMonthly = 0;
    activePlayers.forEach(player => {
      // Considera meses desde a entrada do jogador no ano atual ate o mes corrente.
      const joinedAt = new Date(player.createdAt);
      const startMonth = joinedAt.getFullYear() === currentYear ? joinedAt.getMonth() + 1 : 1;

      for (let m = startMonth; m <= currentMonth; m++) {
        const monthStr = String(m).padStart(2, '0');
        const yearKey = `${player.id}-${currentYear}-${monthStr}`;
        const yearPayment = paymentsMap.get(yearKey);
        if (!yearPayment || !yearPayment.paid) {
          pendingMonthly += yearPayment?.amount || monthlyFeeAmount;
        }
      }
    });

    const pendingIncomeTransactions = (financialTransactions as Transaction[])
      .filter(t => t.type === 'income' && t.status === 'pending')
      .reduce((sum, t) => sum + getCurrentAmount(t), 0);

    const pendingExpenseTransactions = (financialTransactions as Transaction[])
      .filter(t => t.type === 'expense' && t.status === 'pending')
      .reduce((sum, t) => sum + getCurrentAmount(t), 0);

    const pending = pendingMonthly + pendingIncomeTransactions - pendingExpenseTransactions;

    // Gerar pontos do gráfico
    const points = period === 'monthly'
      ? eachDayOfInterval({ start: startDate, end: endDate })
      : eachMonthOfInterval({ start: startDate, end: endDate });

    const chartData = points.map(point => {
      const periodTransactions = transactions.filter(t => {
        const date = new Date(t.date);
        if (period === 'monthly') {
          return format(date, 'yyyy-MM-dd') === format(point, 'yyyy-MM-dd');
        } else {
          return format(date, 'yyyy-MM') === format(point, 'yyyy-MM');
        }
      });

      const periodIncome = periodTransactions
        .filter(t => t.type === 'income' && t.status !== 'pending')
        .reduce((sum, t) => sum + t.amount, 0);

      const periodExpenses = periodTransactions
        .filter(t => t.type === 'expense' && t.status !== 'pending')
        .reduce((sum, t) => sum + t.amount, 0);

      return periodIncome - periodExpenses;
    });

    // Calcular saldo acumulado para o gráfico
    let accumulated = 0;
    const accumulatedData = chartData.map(value => {
      accumulated += value;
      return accumulated;
    });

    return {
      income,
      expenses,
      balance,
      chartData: accumulatedData,
      transactions,
      pending,
    };
  }, [financialTransactions, period, monthlyPayments, suspensions, players, monthlyFeeAmount, cardValues]);

  // Preparar dados de pendências para o dialog
  const pendingDetails = useMemo(() => {
    const now = new Date();
    const currentMonthStart = startOfMonth(now);
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    // Separar entradas pendentes entre mes atual e atrasadas
    const allPendingIncomeTransactions = (financialTransactions as Transaction[])
      .filter(t => t.type === 'income' && t.status === 'pending')
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const overdueIncomeTransactions = allPendingIncomeTransactions
      .filter(t => new Date(t.date) < currentMonthStart)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const pendingIncomeTransactions = allPendingIncomeTransactions
      .filter(t => new Date(t.date) >= currentMonthStart)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const allPendingExpenseTransactions = (financialTransactions as Transaction[])
      .filter(t => t.type === 'expense' && t.status === 'pending')
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const overdueExpenseTransactions = allPendingExpenseTransactions
      .filter(t => new Date(t.date) < currentMonthStart)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const pendingExpenseTransactions = allPendingExpenseTransactions
      .filter(t => new Date(t.date) >= currentMonthStart)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // Filtrar jogadores ativos
    const suspendedPlayerIds = new Set(suspensions.map(s => s.playerId));
    const activePlayers = players.filter(p => !suspendedPlayerIds.has(p.id));
    
    // Criar mapa de pagamentos existentes
    const paymentsMap = new Map<string, typeof monthlyPayments[0]>();
    monthlyPayments.forEach(payment => {
      const key = `${payment.playerId}-${payment.year}-${payment.month}`;
      paymentsMap.set(key, payment);
    });
    
    // Gerar mensalidades pendentes (inclui atrasados) para todos os jogadores ativos
    const pendingMonthlyPayments: Array<{
      id: string;
      playerId: string;
      playerName: string;
      month: string;
      year: number;
      amount: number;
      paid: boolean;
      paidAt?: string;
      isOverdue: boolean;
    }> = [];
    
    activePlayers.forEach(player => {
      // Considera meses desde a entrada do jogador no ano atual ate o mes corrente.
      const joinedAt = new Date(player.createdAt);
      const startMonth = joinedAt.getFullYear() === currentYear ? joinedAt.getMonth() + 1 : 1;

      for (let m = startMonth; m <= currentMonth; m++) {
        const month = String(m).padStart(2, '0');
        const key = `${player.id}-${currentYear}-${month}`;
        const existingPayment = paymentsMap.get(key);

        if (!existingPayment || !existingPayment.paid) {
          pendingMonthlyPayments.push({
            id: existingPayment?.id || '',
            playerId: player.id,
            playerName: player.fullName,
            month,
            year: currentYear,
            amount: existingPayment?.amount || monthlyFeeAmount,
            paid: false,
            paidAt: undefined,
            isOverdue: m < currentMonth,
          });
        }
      }
    });
    
    // Ordenar por mês/ano e depois por nome
    pendingMonthlyPayments.sort((a, b) => {
      const dateA = new Date(a.year, parseInt(a.month) - 1);
      const dateB = new Date(b.year, parseInt(b.month) - 1);
      if (dateA.getTime() !== dateB.getTime()) {
        return dateA.getTime() - dateB.getTime();
      }
      return a.playerName.localeCompare(b.playerName);
    });

    return {
      pendingIncomeTransactions,
      overdueIncomeTransactions,
      pendingExpenseTransactions,
      overdueExpenseTransactions,
      pendingMonthlyPayments,
    };
  }, [financialTransactions, monthlyPayments, players, suspensions, monthlyFeeAmount]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(amount);
  };

  const generateChartPath = () => {
    if (financialData.chartData.length === 0) return '';

    const data = financialData.chartData;
    const max = Math.max(...data.map(Math.abs));
    const min = Math.min(...data);
    const range = max - min || 1;

    const points = data.map((value, index) => {
      const x = (index / (data.length - 1)) * chartWidth;
      const y = chartHeight - ((value - min) / range) * (chartHeight - 40) - 20;
      return { x, y };
    });

    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      path += ` L ${points[i].x} ${points[i].y}`;
    }

    return path;
  };

  const renderChart = () => {
    const path = generateChartPath();
    const isPositive = financialData.balance >= 0;
    
    const now = new Date();
    const startDate = period === 'monthly' ? startOfMonth(now) : startOfYear(now);
    const endDate = period === 'monthly' ? endOfMonth(now) : endOfYear(now);
    const points = period === 'monthly'
      ? eachDayOfInterval({ start: startDate, end: endDate })
      : eachMonthOfInterval({ start: startDate, end: endDate });

    return (
      <View style={{ height: chartHeight + 30, marginTop: 20, marginBottom: 20 }}>
        <Svg width={chartWidth} height={chartHeight}>
          <Defs>
            <SvgLinearGradient id="gradient" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={isPositive ? Colors.success : Colors.error} stopOpacity="0.3" />
              <Stop offset="1" stopColor={isPositive ? Colors.success : Colors.error} stopOpacity="0" />
            </SvgLinearGradient>
          </Defs>
          {path && (
            <>
              <Path
                d={`${path} L ${chartWidth} ${chartHeight} L 0 ${chartHeight} Z`}
                fill="url(#gradient)"
              />
              <Path
                d={path}
                stroke={isPositive ? Colors.success : Colors.error}
                strokeWidth="2"
                fill="none"
              />
            </>
          )}
        </Svg>
        {/* Labels do eixo X */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4, marginTop: 8 }}>
          {points.map((point, index) => {
            // Mostrar apenas alguns labels para não poluir
            const showLabel = period === 'monthly' 
              ? index % 5 === 0 || index === points.length - 1
              : true;
            
            if (!showLabel) return <View key={index} style={{ flex: 1 }} />;
            
            const label = period === 'monthly'
              ? format(point, 'd', { locale: ptBR })
              : format(point, 'MMM', { locale: ptBR });
            
            return (
              <Text key={index} style={{ flex: 1, fontSize: 10, color: Colors.textSecondary, textAlign: 'center' }}>
                {label}
              </Text>
            );
          })}
        </View>
      </View>
    );
  };

  const renderOverview = () => (
    <ScrollView 
      style={{ flex: 1 }} 
      contentContainerStyle={{ paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
    >
      {isLoading ? (
        <View style={{ paddingHorizontal: 16, paddingTop: 20, gap: 16 }}>
          <Skeleton width={200} height={16} />
          <Skeleton width={180} height={40} />
          <Skeleton width="100%" height={200} />
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
            <SkeletonFinancialCard style={{ flex: 1 }} />
            <SkeletonFinancialCard style={{ flex: 1 }} />
          </View>
          <SkeletonFinancialCard />
        </View>
      ) : (
        <>
      {/* Balanço e Período */}
      <View style={{ paddingHorizontal: 16, paddingTop: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <Text style={{ fontSize: 14, color: Colors.textSecondary }}>
            {period === 'monthly' ? 'Balanço mensal' : 'Balanço anual'}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Alternar período mensal/anual"
            onPress={() => setPeriod(period === 'monthly' ? 'annual' : 'monthly')}
            style={{
              backgroundColor: Colors.surface,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 16,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Text style={{ fontSize: 12, color: Colors.text, fontWeight: '600' }}>
              {period === 'monthly' ? 'Mensal' : 'Anual'}
            </Text>
            <Octicons name="arrow-switch" size={24} color={Colors.text} style={{ opacity: 0.6 }} />
          </TouchableOpacity>
        </View>

        <Text style={{
          fontSize: 40,
          fontWeight: 'bold',
          color: financialData.balance >= 0 ? Colors.success : Colors.error,
        }}>
          {formatCurrency(financialData.balance)}
        </Text>

        {renderChart()}
      </View>

      {/* Cards de Entrada e Saída */}
      <View style={{ 
        flexDirection: 'row', 
        paddingHorizontal: 16, 
        gap: 12,
        marginBottom: 24,
      }}>
        <TouchableOpacity
          onPress={() => router.push({ pathname: '/financial-transactions', params: { type: 'income' } })}
          style={{ flex: 1 }}
        >
          <View style={{
            backgroundColor: Colors.surface,
            borderRadius: 16,
            padding: 16,
          }}>
            <View style={{
              backgroundColor: 'rgba(76, 175, 80, 0.2)',
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 8,
              alignSelf: 'flex-start',
              marginBottom: 8,
            }}>
              <Text style={{ fontSize: 12, color: Colors.success, fontWeight: '600' }}>
                Entradas
              </Text>
            </View>
            <Text style={{
              fontSize: 20,
              fontWeight: 'bold',
              color: Colors.text,
            }}>
              {formatCurrency(financialData.income)}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push({ pathname: '/financial-transactions', params: { type: 'expense' } })}
          style={{ flex: 1 }}
        >
          <View style={{
            backgroundColor: Colors.surface,
            borderRadius: 16,
            padding: 16,
          }}>
            <View style={{
              backgroundColor: 'rgba(244, 67, 54, 0.2)',
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 8,
              alignSelf: 'flex-start',
              marginBottom: 8,
            }}>
              <Text style={{ fontSize: 12, color: Colors.error, fontWeight: '600' }}>
                Saídas
              </Text>
            </View>
            <Text style={{
              fontSize: 20,
              fontWeight: 'bold',
              color: Colors.text,
            }}>
              {formatCurrency(financialData.expenses)}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Valor Pendente */}
      <View style={{ paddingHorizontal: 16, marginBottom: 24 }}>
        <TouchableOpacity onPress={() => setShowPendingDialog(true)}>
          <View style={{ backgroundColor: Colors.surface, borderRadius: 16, padding: 16 }}>
            <View style={{
              backgroundColor: 'rgba(255, 193, 7, 0.12)',
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 8,
              alignSelf: 'flex-start',
              marginBottom: 8,
            }}>
              <Text style={{ fontSize: 12, color: Colors.warning, fontWeight: '600' }}>
                Pendente
              </Text>
            </View>
            <Text style={{
              fontSize: 20,
              fontWeight: 'bold',
              color: Colors.text,
            }}>
              {formatCurrency(financialData.pending)}
            </Text>
          </View>
        </TouchableOpacity>
      </View>
        </>
      )}
    </ScrollView>
  );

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
          <Text style={{
            fontSize: 28,
            fontWeight: 'bold',
            color: Colors.text,
          }}>
            Financeiro
          </Text>
        </View>

        {/* Content */}
        {renderOverview()}

        {/* Dialog de Pendências */}
        <Dialog
          visible={showPendingDialog}
          title="Valores pendentes"
          variant="info"
          singleButton
          confirmText="Fechar"
          onConfirm={() => setShowPendingDialog(false)}
          content={
            <ScrollView style={{ maxHeight: 400 }} showsVerticalScrollIndicator={false}>
              <View style={{ gap: 16 }}>
                {/* Seção de Entradas Pendentes */}
                {pendingDetails.pendingIncomeTransactions.length > 0 && (
                  <View>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.success, marginBottom: 8 }}>
                          Entradas pendentes (mês atual)
                        </Text>
                    <View style={{ gap: 8 }}>
                      {pendingDetails.pendingIncomeTransactions.map(t => {
                        const isCard = typeof t.description === 'string' && t.description.toLowerCase().includes('cartão');
                        const player = t.playerId ? players.find(p => p.id === t.playerId) : undefined;
                        // Para cartões, usar primeiro nome; para outras transações, usar apelido se disponível
                        const playerName = player 
                          ? (isCard ? player.fullName.split(' ')[0] : displayName(player))
                          : 'Jogador';
                        const title = isCard ? `Cartão - ${playerName}` : t.description;
                        const subtitle = isCard ? t.description.split(' - ')[0] : undefined;
                        
                        return (
                          <View
                            key={t.id}
                            style={{
                              backgroundColor: Colors.background,
                              padding: 12,
                              borderRadius: 8,
                              borderWidth: 1,
                              borderColor: Colors.border,
                            }}
                          >
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                              <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text }}>
                                  {title}
                                </Text>
                                {subtitle && (
                                  <Text style={{ fontSize: 12, color: Colors.text, marginTop: 2 }}>
                                    {subtitle}
                                  </Text>
                                )}
                                <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 2 }}>
                                  {format(new Date(t.date), 'dd/MM/yyyy', { locale: ptBR })}
                                </Text>
                              </View>
                              <View style={{ alignItems: 'flex-end', gap: 8 }}>
                                <Text style={{ fontSize: 16, fontWeight: 'bold', color: Colors.warning }}>
                                  {formatCurrency(getCurrentAmount(t))}
                                </Text>
                                <TouchableOpacity
                                  onPress={() => requestConfirmTransaction(t)}
                                  disabled={processingKey !== null}
                                  style={{
                                    backgroundColor: processingKey === `tx-${t.id}` ? `${Colors.primary}99` : Colors.primary,
                                    paddingHorizontal: 10,
                                    paddingVertical: 6,
                                    borderRadius: 8,
                                  }}
                                >
                                  <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.background }}>
                                    Confirmar
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                )}

                {/* Seção de Entradas Atrasadas */}
                {pendingDetails.overdueIncomeTransactions.length > 0 && (
                  <View>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.error, marginBottom: 8 }}>
                          Entradas atrasadas
                        </Text>
                    <View style={{ gap: 8 }}>
                      {pendingDetails.overdueIncomeTransactions.map(t => {
                        const isCard = typeof t.description === 'string' && t.description.toLowerCase().includes('cartão');
                        const player = t.playerId ? players.find(p => p.id === t.playerId) : undefined;
                        const playerName = player 
                          ? (isCard ? player.fullName.split(' ')[0] : displayName(player))
                          : 'Jogador';
                        const title = isCard ? `Cartão - ${playerName}` : t.description;
                        const subtitle = isCard ? t.description.split(' - ')[0] : undefined;
                        
                        return (
                          <View
                            key={t.id}
                            style={{
                              backgroundColor: Colors.background,
                              padding: 12,
                              borderRadius: 8,
                              borderWidth: 1,
                              borderColor: Colors.border,
                            }}
                          >
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                              <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text }}>
                                  {title}
                                </Text>
                                {subtitle && (
                                  <Text style={{ fontSize: 12, color: Colors.text, marginTop: 2 }}>
                                    {subtitle}
                                  </Text>
                                )}
                                <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 2 }}>
                                  {format(new Date(t.date), 'dd/MM/yyyy', { locale: ptBR })}
                                </Text>
                              </View>
                              <View style={{ alignItems: 'flex-end', gap: 8 }}>
                                <Text style={{ fontSize: 16, fontWeight: 'bold', color: Colors.warning }}>
                                  {formatCurrency(getCurrentAmount(t))}
                                </Text>
                                <TouchableOpacity
                                  onPress={() => requestConfirmTransaction(t)}
                                  disabled={processingKey !== null}
                                  style={{
                                    backgroundColor: processingKey === `tx-${t.id}` ? `${Colors.primary}99` : Colors.primary,
                                    paddingHorizontal: 10,
                                    paddingVertical: 6,
                                    borderRadius: 8,
                                  }}
                                >
                                  <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.background }}>
                                    Confirmar
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                )}

                {/* Seção de Saídas Pendentes */}
                {pendingDetails.pendingExpenseTransactions.length > 0 && (
                  <View>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.error, marginBottom: 8 }}>
                          Saídas pendentes (mês atual)
                        </Text>
                    <View style={{ gap: 8 }}>
                      {pendingDetails.pendingExpenseTransactions.map(t => {
                        const isCard = typeof t.description === 'string' && t.description.toLowerCase().includes('cartão');
                        const player = t.playerId ? players.find(p => p.id === t.playerId) : undefined;
                        // Para cartões, usar primeiro nome; para outras transações, usar apelido se disponível
                        const playerName = player 
                          ? (isCard ? player.fullName.split(' ')[0] : displayName(player))
                          : 'Jogador';
                        const title = isCard ? `Cartão - ${playerName}` : t.description;
                        const subtitle = isCard ? t.description.split(' - ')[0] : undefined;
                        
                        return (
                          <View
                            key={t.id}
                            style={{
                              backgroundColor: Colors.background,
                              padding: 12,
                              borderRadius: 8,
                              borderWidth: 1,
                              borderColor: Colors.border,
                            }}
                          >
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                              <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text }}>
                                  {title}
                                </Text>
                                {subtitle && (
                                  <Text style={{ fontSize: 12, color: Colors.text, marginTop: 2 }}>
                                    {subtitle}
                                  </Text>
                                )}
                                <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 2 }}>
                                  {format(new Date(t.date), 'dd/MM/yyyy', { locale: ptBR })}
                                </Text>
                              </View>
                              <View style={{ alignItems: 'flex-end', gap: 8 }}>
                                <Text style={{ fontSize: 16, fontWeight: 'bold', color: Colors.warning }}>
                                  -{formatCurrency(getCurrentAmount(t))}
                                </Text>
                                <TouchableOpacity
                                  onPress={() => requestConfirmTransaction(t)}
                                  disabled={processingKey !== null}
                                  style={{
                                    backgroundColor: processingKey === `tx-${t.id}` ? `${Colors.primary}99` : Colors.primary,
                                    paddingHorizontal: 10,
                                    paddingVertical: 6,
                                    borderRadius: 8,
                                  }}
                                >
                                  <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.background }}>
                                    Confirmar
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                )}

                {/* Seção de Saídas Atrasadas */}
                {pendingDetails.overdueExpenseTransactions.length > 0 && (
                  <View>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.error, marginBottom: 8 }}>
                          Saídas atrasadas
                        </Text>
                    <View style={{ gap: 8 }}>
                      {pendingDetails.overdueExpenseTransactions.map(t => {
                        const isCard = typeof t.description === 'string' && t.description.toLowerCase().includes('cartão');
                        const player = t.playerId ? players.find(p => p.id === t.playerId) : undefined;
                        const playerName = player
                          ? (isCard ? player.fullName.split(' ')[0] : displayName(player))
                          : 'Jogador';
                        const title = isCard ? `Cartão - ${playerName}` : t.description;
                        const subtitle = isCard ? t.description.split(' - ')[0] : undefined;

                        return (
                          <View
                            key={t.id}
                            style={{
                              backgroundColor: Colors.background,
                              padding: 12,
                              borderRadius: 8,
                              borderWidth: 1,
                              borderColor: Colors.border,
                            }}
                          >
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                              <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text }}>
                                  {title}
                                </Text>
                                {subtitle && (
                                  <Text style={{ fontSize: 12, color: Colors.text, marginTop: 2 }}>
                                    {subtitle}
                                  </Text>
                                )}
                                <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 2 }}>
                                  {format(new Date(t.date), 'dd/MM/yyyy', { locale: ptBR })}
                                </Text>
                              </View>
                              <View style={{ alignItems: 'flex-end', gap: 8 }}>
                                <Text style={{ fontSize: 16, fontWeight: 'bold', color: Colors.warning }}>
                                  -{formatCurrency(getCurrentAmount(t))}
                                </Text>
                                <TouchableOpacity
                                  onPress={() => requestConfirmTransaction(t)}
                                  disabled={processingKey !== null}
                                  style={{
                                    backgroundColor: processingKey === `tx-${t.id}` ? `${Colors.primary}99` : Colors.primary,
                                    paddingHorizontal: 10,
                                    paddingVertical: 6,
                                    borderRadius: 8,
                                  }}
                                >
                                  <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.background }}>
                                    Confirmar
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                )}

                {/* Seção de Mensalidades Pendentes */}
                {pendingDetails.pendingMonthlyPayments.length > 0 && (
                  <View>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text, marginBottom: 8 }}>
                      Mensalidades pendentes
                    </Text>
                    {(() => {
                      const monthNames: Record<string, string> = {
                        '01': 'Jan', '02': 'Fev', '03': 'Mar', '04': 'Abr',
                        '05': 'Mai', '06': 'Jun', '07': 'Jul', '08': 'Ago',
                        '09': 'Set', '10': 'Out', '11': 'Nov', '12': 'Dez'
                      };

                      const overdueMonthlyPayments = pendingDetails.pendingMonthlyPayments.filter(mp => mp.isOverdue);
                      const currentMonthPendingPayments = pendingDetails.pendingMonthlyPayments.filter(mp => !mp.isOverdue);

                      const renderMonthlyPaymentItem = (mp: PendingMonthlyListItem) => (
                        <View
                          key={mp.id || `${mp.playerId}-${mp.month}-${mp.year}`}
                          style={{
                            backgroundColor: Colors.background,
                            padding: 12,
                            borderRadius: 8,
                            borderWidth: 1,
                            borderColor: Colors.border,
                          }}
                        >
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                            <View style={{ flex: 1 }}>
                              <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text }}>
                                {mp.playerName}
                              </Text>
                              <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 2 }}>
                                {monthNames[mp.month]}/{mp.year}
                              </Text>
                            </View>
                            <View style={{ alignItems: 'flex-end', gap: 8 }}>
                              <Text style={{ fontSize: 16, fontWeight: 'bold', color: Colors.warning }}>
                                {formatCurrency(mp.amount)}
                              </Text>
                              <TouchableOpacity
                                onPress={() => requestConfirmMonthlyPayment(mp)}
                                disabled={processingKey !== null}
                                style={{
                                  backgroundColor: processingKey === `mp-${mp.id || `${mp.playerId}-${mp.year}-${mp.month}`}` ? `${Colors.primary}99` : Colors.primary,
                                  paddingHorizontal: 10,
                                  paddingVertical: 6,
                                  borderRadius: 8,
                                }}
                              >
                                <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.background }}>
                                  Confirmar
                                </Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      );

                      return (
                        <View style={{ gap: 12 }}>
                          {currentMonthPendingPayments.length > 0 && (
                            <View>
                              <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.warning, marginBottom: 8 }}>
                                Mês atual
                              </Text>
                              <View style={{ gap: 8 }}>
                                {currentMonthPendingPayments.map(renderMonthlyPaymentItem)}
                              </View>
                            </View>
                          )}

                          {overdueMonthlyPayments.length > 0 && (
                            <View>
                              <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.error, marginBottom: 8 }}>
                                Meses passados
                              </Text>
                              <View style={{ gap: 8 }}>
                                {overdueMonthlyPayments.map(renderMonthlyPaymentItem)}
                              </View>
                            </View>
                          )}
                        </View>
                      );
                    })()}
                  </View>
                )}

                {pendingDetails.pendingIncomeTransactions.length === 0 && 
                 pendingDetails.overdueIncomeTransactions.length === 0 &&
                 pendingDetails.pendingExpenseTransactions.length === 0 &&
                 pendingDetails.overdueExpenseTransactions.length === 0 &&
                 pendingDetails.pendingMonthlyPayments.length === 0 && (
                  <Text style={{ fontSize: 14, color: Colors.textSecondary, textAlign: 'center', paddingVertical: 20 }}>
                    Nenhum valor pendente
                  </Text>
                )}
              </View>
            </ScrollView>
          }
        />

        <Dialog
          visible={confirmDialog.visible}
          title={confirmDialog.title}
          message={confirmDialog.message}
          variant="info"
          confirmText="Confirmar"
          cancelText="Cancelar"
          onConfirm={handleConfirmDialog}
          onCancel={closeConfirmDialog}
        />

        {successMessage && (
          <Modal transparent visible statusBarTranslucent animationType="none">
            <View pointerEvents="none" style={{ flex: 1 }}>
              <Animated.View
                style={{
                  position: 'absolute',
                  top: 70,
                  left: 16,
                  right: 16,
                  opacity: successOpacity,
                  backgroundColor: Colors.success,
                  borderRadius: 12,
                  paddingVertical: 12,
                  paddingHorizontal: 14,
                  flexDirection: 'row',
                  alignItems: 'center',
                  shadowColor: '#000',
                  shadowOpacity: 0.2,
                  shadowRadius: 8,
                  shadowOffset: { width: 0, height: 4 },
                  elevation: 10,
                }}
              >
                <Ionicons name="checkmark-circle" size={18} color="#fff" style={{ marginRight: 8 }} />
                <Text style={{ color: '#fff', fontSize: 15, fontWeight: '600', flex: 1 }}>{successMessage}</Text>
              </Animated.View>
            </View>
          </Modal>
        )}
      </View>
    </>
  );
}
