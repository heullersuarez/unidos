import React, { useState, useMemo } from 'react';
import { ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { format, getMonth, getYear } from 'date-fns';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';

export default function FinancialScreen() {
  const { user, players, financialTransactions, monthlyPayments } = useApp();
  const [selectedTab, setSelectedTab] = useState<'overview' | 'payments' | 'transactions'>('overview');

  const currentMonth = format(new Date(), 'MM');
  const currentYear = getYear(new Date());

  const financialSummary = useMemo(() => {
    const totalIncome = financialTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalExpenses = financialTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const monthlyFees = monthlyPayments
      .filter(p => p.paid && p.month === currentMonth && p.year === currentYear)
      .reduce((sum, p) => sum + p.amount, 0);

    const balance = totalIncome + monthlyFees - totalExpenses;

    const paidPlayers = monthlyPayments.filter(
      p => p.paid && p.month === currentMonth && p.year === currentYear
    ).length;

    const unpaidPlayers = players.length - paidPlayers;

    return {
      totalIncome: totalIncome + monthlyFees,
      totalExpenses,
      balance,
      monthlyFees,
      paidPlayers,
      unpaidPlayers,
    };
  }, [financialTransactions, monthlyPayments, currentMonth, currentYear, players]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(amount);
  };

  const getPaymentStatus = (playerId: string) => {
    return monthlyPayments.find(
      p => p.playerId === playerId && p.month === currentMonth && p.year === currentYear
    )?.paid || false;
  };

  const renderOverview = () => (
    <>
      <Card style={{ marginBottom: 16 }}>
        <Text style={{
          fontSize: 18,
          fontWeight: 'bold',
          color: Colors.text,
          marginBottom: 16,
          textAlign: 'center',
        }}>
          Resumo Financeiro - {format(new Date(), 'MMMM/yyyy')}
        </Text>

        <View style={{
          flexDirection: 'row',
          justifyContent: 'space-around',
          marginBottom: 16,
        }}>
          <View style={{ alignItems: 'center' }}>
            <Text style={{
              fontSize: 20,
              fontWeight: 'bold',
              color: Colors.success,
            }}>
              {formatCurrency(financialSummary.totalIncome)}
            </Text>
            <Text style={{
              fontSize: 12,
              color: Colors.textSecondary,
            }}>
              Receitas
            </Text>
          </View>

          <View style={{ alignItems: 'center' }}>
            <Text style={{
              fontSize: 20,
              fontWeight: 'bold',
              color: Colors.error,
            }}>
              {formatCurrency(financialSummary.totalExpenses)}
            </Text>
            <Text style={{
              fontSize: 12,
              color: Colors.textSecondary,
            }}>
              Despesas
            </Text>
          </View>

          <View style={{ alignItems: 'center' }}>
            <Text style={{
              fontSize: 20,
              fontWeight: 'bold',
              color: financialSummary.balance >= 0 ? Colors.primary : Colors.error,
            }}>
              {formatCurrency(financialSummary.balance)}
            </Text>
            <Text style={{
              fontSize: 12,
              color: Colors.textSecondary,
            }}>
              Saldo
            </Text>
          </View>
        </View>

        <View style={{
          backgroundColor: Colors.surface,
          padding: 12,
          borderRadius: 8,
        }}>
          <Text style={{
            fontSize: 14,
            color: Colors.textSecondary,
            marginBottom: 4,
          }}>
            Mensalidades deste mês:
          </Text>
          <Text style={{
            fontSize: 16,
            fontWeight: '600',
            color: Colors.text,
          }}>
            {financialSummary.paidPlayers} pagos • {financialSummary.unpaidPlayers} pendentes
          </Text>
        </View>
      </Card>

      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
        <Button
          title="Registrar Receita"
          onPress={() => {}
            // router.push('/add-transaction?type=income')
          }
          style={{ flex: 1 }}
          size="small"
        />
        <Button
          title="Registrar Despesa"
          onPress={() => {}
            // router.push('/add-transaction?type=expense')
          }
          variant="outline"
          style={{ flex: 1 }}
          size="small"
        />
      </View>

      <Card>
        <Text style={{
          fontSize: 16,
          fontWeight: 'bold',
          color: Colors.text,
          marginBottom: 12,
        }}>
          Últimas Transações
        </Text>

        {financialTransactions.slice(0, 5).map((transaction) => (
          <View
            key={transaction.id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 8,
              borderBottomWidth: 1,
              borderBottomColor: Colors.border,
            }}
          >
            <Ionicons
              name={transaction.type === 'income' ? 'trending-up' : 'trending-down'}
              size={20}
              color={transaction.type === 'income' ? Colors.success : Colors.error}
              style={{ marginRight: 12 }}
            />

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
                {format(new Date(transaction.date), 'dd/MM/yyyy')}
              </Text>
            </View>

            <Text style={{
              fontSize: 14,
              fontWeight: 'bold',
              color: transaction.type === 'income' ? Colors.success : Colors.error,
            }}>
              {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount)}
            </Text>
          </View>
        ))}

        {financialTransactions.length === 0 && (
          <Text style={{
            fontSize: 14,
            color: Colors.textSecondary,
            textAlign: 'center',
            paddingVertical: 16,
          }}>
            Nenhuma transação registrada
          </Text>
        )}
      </Card>
    </>
  );

  const renderPayments = () => (
    <Card>
      <View style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
      }}>
        <Text style={{
          fontSize: 16,
          fontWeight: 'bold',
          color: Colors.text,
        }}>
          Mensalidades - {format(new Date(), 'MMMM/yyyy')}
        </Text>

        {user?.isAdmin && (
          <TouchableOpacity
            onPress={() => {}}
              // router.push('/manage-payments')
            style={{
              backgroundColor: Colors.primary,
              borderRadius: 16,
              width: 32,
              height: 32,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="settings" size={16} color={Colors.background} />
          </TouchableOpacity>
        )}
      </View>

      {players.map((player) => {
        const isPaid = getPaymentStatus(player.id);
        
        return (
          <View
            key={player.id}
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
              backgroundColor: Colors.surface,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12,
              borderWidth: 2,
              borderColor: isPaid ? Colors.success : Colors.error,
            }}>
              <Text style={{
                fontSize: 16,
                fontWeight: 'bold',
                color: isPaid ? Colors.success : Colors.error,
              }}>
                {player.fullName.charAt(0).toUpperCase()}
              </Text>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={{
                fontSize: 14,
                fontWeight: '500',
                color: Colors.text,
              }}>
                {player.fullName}
              </Text>
              <Text style={{
                fontSize: 12,
                color: Colors.textSecondary,
              }}>
                R$ 50,00
              </Text>
            </View>

            <View style={{
              backgroundColor: isPaid ? Colors.success : Colors.error,
              paddingHorizontal: 12,
              paddingVertical: 4,
              borderRadius: 12,
            }}>
              <Text style={{
                fontSize: 12,
                fontWeight: '600',
                color: Colors.background,
              }}>
                {isPaid ? 'PAGO' : 'PENDENTE'}
              </Text>
            </View>
          </View>
        );
      })}
    </Card>
  );

  const renderTransactions = () => (
    <Card>
      <View style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
      }}>
        <Text style={{
          fontSize: 16,
          fontWeight: 'bold',
          color: Colors.text,
        }}>
          Todas as Transações
        </Text>

        {user?.isAdmin && (
          <TouchableOpacity
            onPress={ () => {}
              // () => router.push('/add-transaction')
            }
            style={{
              backgroundColor: Colors.primary,
              borderRadius: 16,
              width: 32,
              height: 32,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="add" size={16} color={Colors.background} />
          </TouchableOpacity>
        )}
      </View>

      {financialTransactions
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .map((transaction) => (
          <View
            key={transaction.id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 8,
              borderBottomWidth: 1,
              borderBottomColor: Colors.border,
            }}
          >
            <Ionicons
              name={transaction.type === 'income' ? 'trending-up' : 'trending-down'}
              size={20}
              color={transaction.type === 'income' ? Colors.success : Colors.error}
              style={{ marginRight: 12 }}
            />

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
                {transaction.category} • {format(new Date(transaction.date), 'dd/MM/yyyy')}
              </Text>
            </View>

            <Text style={{
              fontSize: 14,
              fontWeight: 'bold',
              color: transaction.type === 'income' ? Colors.success : Colors.error,
            }}>
              {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount)}
            </Text>
          </View>
        ))}

      {financialTransactions.length === 0 && (
        <Text style={{
          fontSize: 14,
          color: Colors.textSecondary,
          textAlign: 'center',
          paddingVertical: 16,
        }}>
          Nenhuma transação registrada
        </Text>
      )}
    </Card>
  );

  return (
    <>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        <View style={{
          paddingTop: 60,
          paddingHorizontal: 16,
          paddingBottom: 16,
          backgroundColor: Colors.surface,
        }}>
          <Text style={{
            fontSize: 24,
            fontWeight: 'bold',
            color: Colors.text,
            textAlign: 'center',
            marginBottom: 16,
          }}>
            Financeiro
          </Text>

          <View style={{
            flexDirection: 'row',
            backgroundColor: Colors.background,
            borderRadius: 8,
            padding: 4,
            opacity: 0.5,
          }}>
            {[
              { key: 'overview', label: 'Resumo' },
              { key: 'payments', label: 'Mensalidades' },
              { key: 'transactions', label: 'Transações' },
            ].map((tab) => (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setSelectedTab(tab.key as any)}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  paddingHorizontal: 12,
                  backgroundColor: selectedTab === tab.key ? Colors.primary : 'transparent',
                  borderRadius: 6,
                  alignItems: 'center',
                }}
                disabled
              >
                <Text style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: selectedTab === tab.key ? Colors.background : Colors.textSecondary,
                }}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <ScrollView
          style={{ flex: 1, opacity: 0.5 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          scrollEnabled={false}
        >
          {selectedTab === 'overview' && renderOverview()}
          {selectedTab === 'payments' && renderPayments()}
          {selectedTab === 'transactions' && renderTransactions()}
        </ScrollView>

        <View style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 999,
        }}>
          <View style={{
            backgroundColor: Colors.surface,
            borderRadius: 16,
            padding: 32,
            alignItems: 'center',
          }}>
            <Ionicons
              name="hammer-outline"
              size={64}
              color={Colors.primary}
              style={{ marginBottom: 16 }}
            />
            <Text style={{
              fontSize: 24,
              fontWeight: 'bold',
              color: Colors.text,
              marginBottom: 8,
              textAlign: 'center',
            }}>
              Em desenvolvimento
            </Text>
            <Text style={{
              fontSize: 14,
              color: Colors.textSecondary,
              textAlign: 'center',
            }}>
              Esta funcionalidade está sendo aprimorada
            </Text>
          </View>
        </View>
      </View>
    </>
  );
}
