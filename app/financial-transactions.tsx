import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { format, isBefore } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import Colors from '@/constants/Colors';
import { router, useLocalSearchParams } from 'expo-router';

type TransactionType = 'income' | 'expense';
type TabType = 'all' | 'monthly';

interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: 'income' | 'expense';
  date: string;
  category?: string;
}

interface PlayerPayment {
  playerId: string;
  playerName: string;
  amount: number;
  dueDate: string;
  paidDate?: string;
  month: string;
  year: number;
  status: 'paid' | 'pending' | 'overdue';
}

interface MonthlyPaymentGroup {
  month: string;
  year: number;
  monthLabel: string;
  payments: PlayerPayment[];
  totalPaid: number;
  totalPending: number;
  totalOverdue: number;
}

export default function FinancialTransactionsScreen() {
  const params = useLocalSearchParams();
  const transactionType = (params.type as TransactionType) || 'income';
  const { players, financialTransactions = [], monthlyPayments = [] } = useApp();
  const [selectedTab, setSelectedTab] = useState<TabType>('all');
  const [expandedMonths, setExpandedMonths] = useState<Set<string>>(new Set());

  const isIncome = transactionType === 'income';

  // Exibir apenas entradas e saídas de outubro e novembro
  const transactions = useMemo(() => {
    return (financialTransactions as Transaction[])
      .filter(t => t.type === transactionType)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [financialTransactions, transactionType]);



  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(amount);
  };

  const toggleMonth = (monthKey: string) => {
    setExpandedMonths(prev => {
      const newSet = new Set(prev);
      if (newSet.has(monthKey)) {
        newSet.delete(monthKey);
      } else {
        newSet.add(monthKey);
      }
      return newSet;
    });
  };

  const renderPaymentItem = (payment: PlayerPayment, showMonth: boolean = false) => (
    <View
      key={`${payment.playerId}-${payment.month}-${payment.year}`}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
      }}
    >
      <View style={{
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: 
          payment.status === 'paid' ? 'rgba(76, 175, 80, 0.2)' :
          payment.status === 'overdue' ? 'rgba(244, 67, 54, 0.2)' :
          'rgba(255, 152, 0, 0.2)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
      }}>
        <Text style={{
          fontSize: 18,
          fontWeight: 'bold',
          color: 
            payment.status === 'paid' ? Colors.success :
            payment.status === 'overdue' ? Colors.error :
            '#FF9800',
        }}>
          {payment.playerName.charAt(0).toUpperCase()}
        </Text>
      </View>

      <View style={{ flex: 1 }}>
        <Text style={{
          fontSize: 14,
          fontWeight: '600',
          color: Colors.text,
        }}>
          {payment.playerName}
        </Text>
        <Text style={{
          fontSize: 12,
          color: Colors.textSecondary,
        }}>
          {formatCurrency(payment.amount)} • Venc: {format(new Date(payment.dueDate), 'dd/MM/yyyy')}
          {showMonth && ` • ${format(new Date(payment.year, parseInt(payment.month) - 1), 'MMM/yy', { locale: ptBR })}`}
        </Text>
      </View>

      <View style={{
        backgroundColor: 
          payment.status === 'paid' ? Colors.success :
          payment.status === 'overdue' ? Colors.error :
          '#FF9800',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
      }}>
        <Text style={{
          fontSize: 11,
          fontWeight: '700',
          color: Colors.background,
        }}>
          {payment.status === 'paid' ? 'PAGO' :
           payment.status === 'overdue' ? 'ATRASADO' :
           'PENDENTE'}
        </Text>
      </View>
    </View>
  );

  const renderAllTransactions = () => (
    <View style={{
      backgroundColor: Colors.surface,
      borderRadius: 16,
      padding: 16,
      marginBottom: 16,
    }}>
      {transactions.map((transaction) => (
        <View
          key={transaction.id}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingVertical: 12,
            borderBottomWidth: 1,
            borderBottomColor: Colors.border,
          }}
        >
          <View style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: isIncome 
              ? 'rgba(76, 175, 80, 0.2)' 
              : 'rgba(244, 67, 54, 0.2)',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12,
          }}>
            <Ionicons
              name={isIncome ? 'arrow-down' : 'arrow-up'}
              size={20}
              color={isIncome ? Colors.success : Colors.error}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={{
              fontSize: 14,
              fontWeight: '500',
              color: Colors.text,
            }}>
              {transaction.description}
            </Text>
            <Text style={{
              fontSize: 12,
              color: Colors.textSecondary,
            }}>
              {format(new Date(transaction.date), "d 'de' MMMM", { locale: ptBR })}
            </Text>
          </View>

          <Text style={{
            fontSize: 16,
            fontWeight: 'bold',
            color: isIncome ? Colors.success : Colors.error,
          }}>
            {formatCurrency(transaction.amount)}
          </Text>
        </View>
      ))}

      {transactions.length === 0 && (
        <Text style={{
          fontSize: 14,
          color: Colors.textSecondary,
          textAlign: 'center',
          paddingVertical: 20,
        }}>
          Nenhuma {isIncome ? 'entrada' : 'saída'} registrada
        </Text>
      )}
    </View>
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
          flexDirection: 'row',
          alignItems: 'center',
          gap: 16,
        }}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>

          <Text style={{
            fontSize: 24,
            fontWeight: 'bold',
            color: Colors.text,
            flex: 1,
          }}>
            {isIncome ? 'Entradas' : 'Saídas'}
          </Text>
        </View>

        {/* Tabs - Only show for income */}
        {isIncome && (
          <View style={{
            paddingHorizontal: 16,
            marginBottom: 16,
          }}>
            <View style={{
              flexDirection: 'row',
              backgroundColor: Colors.surface,
              borderRadius: 12,
              padding: 4,
            }}>
              <TouchableOpacity
                onPress={() => setSelectedTab('all')}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  backgroundColor: selectedTab === 'all' ? Colors.primary : 'transparent',
                  borderRadius: 8,
                  alignItems: 'center',
                }}
              >
                <Text style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: selectedTab === 'all' ? Colors.background : Colors.textSecondary,
                }}>
                  Todas
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setSelectedTab('monthly')}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  backgroundColor: selectedTab === 'monthly' ? Colors.primary : 'transparent',
                  borderRadius: 8,
                  alignItems: 'center',
                }}
              >
                <Text style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: selectedTab === 'monthly' ? Colors.background : Colors.textSecondary,
                }}>
                  Mensalidades
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Content */}
        <ScrollView 
          style={{ flex: 1 }} 
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
        >
          {renderAllTransactions()}
        </ScrollView>

        {/* Floating Action Button */}
        <TouchableOpacity
          onPress={() => {
            router.push(`/add-financial-transaction?type=${transactionType}`);
          }}
          style={{
            position: 'absolute',
            bottom: 90,
            right: 20,
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: Colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 8,
          }}
        >
          <Ionicons name="add" size={28} color={Colors.background} />
        </TouchableOpacity>
      </View>
    </>
  );
}
