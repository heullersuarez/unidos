import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons, Octicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, eachMonthOfInterval, startOfYear, endOfYear } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import Colors from '@/constants/Colors';
import { router } from 'expo-router';
import Svg, { Path, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';

type Period = 'monthly' | 'annual';

interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: 'income' | 'expense';
  date: string;
  category?: string;
}

export default function FinancialScreen() {
  const { user, players, financialTransactions = [], monthlyPayments = [] } = useApp();
  const [period, setPeriod] = useState<Period>('monthly');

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

    const income = transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const expenses = transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const balance = income - expenses;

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
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);

      const periodExpenses = periodTransactions
        .filter(t => t.type === 'expense')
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
    };
  }, [financialTransactions, period]);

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

    return (
      <View style={{ height: chartHeight, marginTop: 20, marginBottom: 20 }}>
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
      </View>
    );
  };

  const renderOverview = () => (
    <ScrollView 
      style={{ flex: 1 }} 
      contentContainerStyle={{ paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
    >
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
      </View>
    </>
  );
}
