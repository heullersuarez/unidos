import React, { useState, useEffect } from 'react';
import { ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import Dialog from '@/components/ui/Dialog';
import Input from '@/components/ui/Input';
import { StorageService } from '@/utils/storage';
import { useApp } from '@/contexts/AppContext';

export default function SettingsScreen() {
  const { monthlyPayments, updateMonthlyPayment, refreshData } = useApp();
  const [monthlyFeeAmount, setMonthlyFeeAmount] = useState<string>('30');
  const [cardValues, setCardValues] = useState({ yellow: 2, secondYellow: 5, red: 10 });
  const [rankingPoints, setRankingPoints] = useState({
    presence: 3,
    victory: 3,
    draw: 1,
    goal: 1,
    manOfTheMatch: 5,
    monthlyPayment: 5,
    yellowCard: -1,
    secondYellowCard: -3,
    redCard: -2,
    ownGoal: -1,
  });
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message?: string; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'; onConfirm?: () => void; single?: boolean }>({ visible: false, title: '' });
  const [editDialog, setEditDialog] = useState(false);
  const [editCardDialog, setEditCardDialog] = useState<'yellow' | 'secondYellow' | 'red' | null>(null);
  const [editRankingDialog, setEditRankingDialog] = useState<'presence' | 'victory' | 'draw' | 'goal' | 'manOfTheMatch' | 'monthlyPayment' | 'yellowCard' | 'secondYellowCard' | 'redCard' | 'ownGoal' | null>(null);
  const [tempValue, setTempValue] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadMonthlyFeeAmount();
    loadCardValues();
    loadRankingPoints();
  }, []);

  const loadMonthlyFeeAmount = async () => {
    const amount = await StorageService.getMonthlyFeeAmount();
    setMonthlyFeeAmount(amount.toString());
  };

  const loadCardValues = async () => {
    const values = await StorageService.getCardValues();
    setCardValues(values);
  };

  const loadRankingPoints = async () => {
    const points = await StorageService.getRankingPoints();
    setRankingPoints(points);
  };

  const handleEditMonthlyFee = () => {
    setTempValue(monthlyFeeAmount);
    setEditDialog(true);
  };

  const handleSaveMonthlyFee = async () => {
    const value = parseFloat(tempValue);
    if (isNaN(value) || value <= 0) {
      setDialog({
        visible: true,
        title: 'Valor inválido',
        message: 'Por favor, insira um valor numérico válido maior que zero.',
        variant: 'warning',
        single: true,
        onConfirm: () => setDialog({ visible: false, title: '' }),
      });
      return;
    }

    setLoading(true);
    try {
      // Salvar novo valor padrão
      await StorageService.setMonthlyFeeAmount(value);
      setMonthlyFeeAmount(value.toString());
      
      // Atualizar mensalidades do mês atual em diante
      const currentDate = new Date();
      const currentMonth = currentDate.getMonth() + 1;
      const currentYear = currentDate.getFullYear();
      
      // Filtrar e atualizar pagamentos futuros (não pagos)
      const updatePromises = monthlyPayments
        .filter(payment => {
          if (payment.paid) return false; // Não atualizar pagos
          const paymentYear = payment.year;
          const paymentMonth = parseInt(payment.month);
          
          // Verificar se é do mês atual ou futuro
          if (paymentYear > currentYear) return true;
          if (paymentYear === currentYear && paymentMonth >= currentMonth) return true;
          return false;
        })
        .map(payment => updateMonthlyPayment(payment.id, { amount: value }));
      
      await Promise.all(updatePromises);
      
      // Atualizar dados no contexto
      await refreshData();
      
      setEditDialog(false);
      setDialog({
        visible: true,
        title: 'Sucesso',
        message: `Valor atualizado para R$ ${value.toFixed(2)}. As mensalidades do mês atual e futuras foram atualizadas.`,
        variant: 'success',
        single: true,
        onConfirm: () => setDialog({ visible: false, title: '' }),
      });
    } catch (error) {
      setDialog({
        visible: true,
        title: 'Erro',
        message: 'Não foi possível atualizar o valor da mensalidade.',
        variant: 'destructive',
        single: true,
        onConfirm: () => setDialog({ visible: false, title: '' }),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEditCardValue = (cardType: 'yellow' | 'secondYellow' | 'red') => {
    setTempValue(cardValues[cardType].toString());
    setEditCardDialog(cardType);
  };

  const handleSaveCardValue = async () => {
    if (!editCardDialog) return;
    
    const value = parseFloat(tempValue);
    if (isNaN(value) || value < 0) {
      setDialog({
        visible: true,
        title: 'Valor inválido',
        message: 'Por favor, insira um valor numérico válido maior ou igual a zero.',
        variant: 'warning',
        single: true,
        onConfirm: () => setDialog({ visible: false, title: '' }),
      });
      return;
    }

    setLoading(true);
    try {
      const newCardValues = { ...cardValues, [editCardDialog]: value };
      await StorageService.setCardValues(newCardValues);
      setCardValues(newCardValues);
      
      setEditCardDialog(null);
      setDialog({
        visible: true,
        title: 'Sucesso',
        message: `Valor do cartão atualizado para R$ ${value.toFixed(2)}.`,
        variant: 'success',
        single: true,
        onConfirm: () => setDialog({ visible: false, title: '' }),
      });
    } catch (error) {
      setDialog({
        visible: true,
        title: 'Erro',
        message: 'Não foi possível atualizar o valor do cartão.',
        variant: 'destructive',
        single: true,
        onConfirm: () => setDialog({ visible: false, title: '' }),
      });
    } finally {
      setLoading(false);
    }
  };

  const getCardTypeLabel = (cardType: 'yellow' | 'secondYellow' | 'red' | null) => {
    switch (cardType) {
      case 'yellow': return 'Cartão amarelo';
      case 'secondYellow': return 'Segundo cartão amarelo';
      case 'red': return 'Cartão vermelho direto';
      default: return '';
    }
  };

  const handleEditRankingPoint = (pointType: 'presence' | 'victory' | 'draw' | 'goal' | 'manOfTheMatch' | 'monthlyPayment' | 'yellowCard' | 'secondYellowCard' | 'redCard' | 'ownGoal') => {
    setTempValue(rankingPoints[pointType].toString());
    setEditRankingDialog(pointType);
  };

  const handleSaveRankingPoint = async () => {
    if (!editRankingDialog) return;
    
    const value = parseFloat(tempValue);
    if (isNaN(value)) {
      setDialog({
        visible: true,
        title: 'Valor inválido',
        message: 'Por favor, insira um valor numérico válido.',
        variant: 'warning',
        single: true,
        onConfirm: () => setDialog({ visible: false, title: '' }),
      });
      return;
    }

    setLoading(true);
    try {
      const newRankingPoints = { ...rankingPoints, [editRankingDialog]: value };
      await StorageService.setRankingPoints(newRankingPoints);
      setRankingPoints(newRankingPoints);
      
      // Recalcular ranking com novos pontos
      await refreshData();
      
      setEditRankingDialog(null);
      setDialog({
        visible: true,
        title: 'Sucesso',
        message: `Pontuação atualizada para ${value >= 0 ? '+' : ''}${value} pontos. As alterações afetarão apenas partidas futuras.`,
        variant: 'success',
        single: true,
        onConfirm: () => setDialog({ visible: false, title: '' }),
      });
    } catch (error) {
      setDialog({
        visible: true,
        title: 'Erro',
        message: 'Não foi possível atualizar a pontuação.',
        variant: 'destructive',
        single: true,
        onConfirm: () => setDialog({ visible: false, title: '' }),
      });
    } finally {
      setLoading(false);
    }
  };

  const getRankingPointLabel = (pointType: 'presence' | 'victory' | 'draw' | 'goal' | 'manOfTheMatch' | 'monthlyPayment' | 'yellowCard' | 'secondYellowCard' | 'redCard' | 'ownGoal' | null) => {
    switch (pointType) {
      case 'presence': return 'Presença em partida';
      case 'victory': return 'Vitória';
      case 'draw': return 'Empate';
      case 'goal': return 'Gol marcado';
      case 'manOfTheMatch': return 'Craque do jogo';
      case 'monthlyPayment': return 'Mensalidade paga';
      case 'yellowCard': return 'Cartão amarelo';
      case 'secondYellowCard': return 'Expulsão por 2 amarelos';
      case 'redCard': return 'Cartão vermelho direto';
      case 'ownGoal': return 'Gol contra';
      default: return '';
    }
  };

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
        }}>
          <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <Text style={{
            fontSize: 20,
            fontWeight: 'bold',
            color: Colors.text,
          }}>
            Configurações
          </Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16 }}
        >
          <Dialog
            visible={dialog.visible}
            title={dialog.title}
            message={dialog.message}
            variant={dialog.variant}
            confirmText="OK"
            singleButton={dialog.single}
            onConfirm={dialog.onConfirm ?? (() => setDialog({ visible: false, title: '' }))}
            onCancel={() => setDialog({ visible: false, title: '' })}
          />

          <Dialog
            visible={editDialog}
            title="Valor da mensalidade"
            message="Digite o novo valor da mensalidade:"
            variant="default"
            confirmText="Salvar"
            cancelText="Cancelar"
            onConfirm={handleSaveMonthlyFee}
            onCancel={() => setEditDialog(false)}
            content={
              <Input
                placeholder="Ex: 50.00"
                value={tempValue}
                onChangeText={setTempValue}
                keyboardType="numeric"
              />
            }
          />

          <Dialog
            visible={editCardDialog !== null}
            title={getCardTypeLabel(editCardDialog)}
            message="Digite o novo valor:"
            variant="default"
            confirmText="Salvar"
            cancelText="Cancelar"
            onConfirm={handleSaveCardValue}
            onCancel={() => setEditCardDialog(null)}
            content={
              <Input
                placeholder="Ex: 2.00"
                value={tempValue}
                onChangeText={setTempValue}
                keyboardType="numeric"
              />
            }
          />

          <Dialog
            visible={editRankingDialog !== null}
            title={getRankingPointLabel(editRankingDialog)}
            message="Digite o novo valor de pontos:"
            variant="default"
            confirmText="Salvar"
            cancelText="Cancelar"
            onConfirm={handleSaveRankingPoint}
            onCancel={() => setEditRankingDialog(null)}
            content={
              <Input
                placeholder="Ex: 3"
                value={tempValue}
                onChangeText={setTempValue}
                keyboardType="numeric"
              />
            }
          />

          <Card>
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: Colors.text,
              marginBottom: 16,
            }}>
              Financeiro
            </Text>

            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
              }}
              onPress={handleEditMonthlyFee}
            >
              <Ionicons
                name="cash-outline"
                size={24}
                color={Colors.primary}
                style={{ marginRight: 16 }}
              />
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: Colors.text,
                  marginBottom: 4,
                }}>
                  Valor mensalidade
                </Text>
                <Text style={{
                  fontSize: 14,
                  color: Colors.textSecondary,
                }}>
                  R$ {parseFloat(monthlyFeeAmount).toFixed(2)}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={Colors.textMuted}
              />
            </TouchableOpacity>
          </Card>

          <Card style={{ marginTop: 16 }}>
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: Colors.text,
              marginBottom: 16,
            }}>
              Cartões
            </Text>

            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: Colors.border,
              }}
              onPress={() => handleEditCardValue('yellow')}
            >
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: Colors.text,
                  marginBottom: 4,
                }}>
                  Amarelo
                </Text>
                <Text style={{
                  fontSize: 14,
                  color: Colors.textSecondary,
                }}>
                  R$ {cardValues.yellow.toFixed(2)}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', marginLeft: 16, alignItems: 'center' }}>
                <Ionicons
                  name="square"
                  size={24}
                  color="#FDD835"
                  style={{ marginRight: 0 }}
                />
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={Colors.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: Colors.border,
              }}
              onPress={() => handleEditCardValue('secondYellow')}
            >
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: Colors.text,
                  marginBottom: 4,
                }}>
                  Segundo amarelo
                </Text>
                <Text style={{
                  fontSize: 14,
                  color: Colors.textSecondary,
                }}>
                  R$ {cardValues.secondYellow.toFixed(2)}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', marginLeft: 16, alignItems: 'center' }}>
                <Ionicons
                  name="square"
                  size={24}
                  color="#FDD835"
                  style={{ marginRight: 4 }}
                />
                <Ionicons
                  name="square"
                  size={24}
                  color="#FDD835"
                />
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={Colors.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
              }}
              onPress={() => handleEditCardValue('red')}
            >
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: Colors.text,
                  marginBottom: 4,
                }}>
                  Vermelho direto
                </Text>
                <Text style={{
                  fontSize: 14,
                  color: Colors.textSecondary,
                }}>
                  R$ {cardValues.red.toFixed(2)}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', marginLeft: 16, alignItems: 'center' }}>
                <Ionicons
                  name="square"
                  size={24}
                  color={Colors.error}
                  style={{ marginRight: 0 }}
                />
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={Colors.textMuted}
              />
            </TouchableOpacity>
          </Card>

          <Card style={{ marginTop: 16 }}>
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: Colors.text,
              marginBottom: 16,
            }}>
              Ranking
            </Text>

            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
                paddingLeft: 12,
                borderBottomWidth: 1,
                borderBottomColor: Colors.border,
              }}
              onPress={() => handleEditRankingPoint('presence')}
            >
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: Colors.text,
                  marginBottom: 4,
                }}>
                  Presença em partida
                </Text>
                <Text style={{
                  fontSize: 14,
                  color: Colors.success,
                }}>
                  +{rankingPoints.presence} {rankingPoints.presence === 1 ? 'ponto' : 'pontos'}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={Colors.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
                paddingLeft: 12,
                borderBottomWidth: 1,
                borderBottomColor: Colors.border,
              }}
              onPress={() => handleEditRankingPoint('victory')}
            >
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: Colors.text,
                  marginBottom: 4,
                }}>
                  Vitória
                </Text>
                <Text style={{
                  fontSize: 14,
                  color: Colors.success,
                }}>
                  +{rankingPoints.victory} {rankingPoints.victory === 1 ? 'ponto' : 'pontos'}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={Colors.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
                paddingLeft: 12,
                borderBottomWidth: 1,
                borderBottomColor: Colors.border,
              }}
              onPress={() => handleEditRankingPoint('draw')}
            >
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: Colors.text,
                  marginBottom: 4,
                }}>
                  Empate
                </Text>
                <Text style={{
                  fontSize: 14,
                  color: Colors.success,
                }}>
                  +{rankingPoints.draw} {rankingPoints.draw === 1 ? 'ponto' : 'pontos'}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={Colors.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
                paddingLeft: 12,
                borderBottomWidth: 1,
                borderBottomColor: Colors.border,
              }}
              onPress={() => handleEditRankingPoint('goal')}
            >
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: Colors.text,
                  marginBottom: 4,
                }}>
                  Gol marcado
                </Text>
                <Text style={{
                  fontSize: 14,
                  color: Colors.success,
                }}>
                  +{rankingPoints.goal} {rankingPoints.goal === 1 ? 'ponto' : 'pontos'} por gol
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={Colors.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
                paddingLeft: 12,
                borderBottomWidth: 1,
                borderBottomColor: Colors.border,
              }}
              onPress={() => handleEditRankingPoint('manOfTheMatch')}
            >
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: Colors.text,
                  marginBottom: 4,
                }}>
                  Craque do jogo
                </Text>
                <Text style={{
                  fontSize: 14,
                  color: Colors.success,
                }}>
                  +{rankingPoints.manOfTheMatch} {rankingPoints.manOfTheMatch === 1 ? 'ponto' : 'pontos'}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={Colors.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
                paddingLeft: 12,
                borderBottomWidth: 1,
                borderBottomColor: Colors.border,
              }}
              onPress={() => handleEditRankingPoint('monthlyPayment')}
            >
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: Colors.text,
                  marginBottom: 4,
                }}>
                  Mensalidade paga
                </Text>
                <Text style={{
                  fontSize: 14,
                  color: Colors.success,
                }}>
                  +{rankingPoints.monthlyPayment} {rankingPoints.monthlyPayment === 1 ? 'ponto' : 'pontos'} por mês
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={Colors.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
                paddingLeft: 12,
                borderBottomWidth: 1,
                borderBottomColor: Colors.border,
              }}
              onPress={() => handleEditRankingPoint('yellowCard')}
            >
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: Colors.text,
                  marginBottom: 4,
                }}>
                  Cartão amarelo
                </Text>
                <Text style={{
                  fontSize: 14,
                  color: Colors.error,
                }}>
                  {rankingPoints.yellowCard} {Math.abs(rankingPoints.yellowCard) === 1 ? 'ponto' : 'pontos'}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={Colors.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
                paddingLeft: 12,
                borderBottomWidth: 1,
                borderBottomColor: Colors.border,
              }}
              onPress={() => handleEditRankingPoint('secondYellowCard')}
            >
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: Colors.text,
                  marginBottom: 4,
                }}>
                  Expulsão por segundo amarelo
                </Text>
                <Text style={{
                  fontSize: 14,
                  color: Colors.error,
                }}>
                  {rankingPoints.secondYellowCard} {Math.abs(rankingPoints.secondYellowCard) === 1 ? 'ponto' : 'pontos'}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={Colors.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
                paddingLeft: 12,
                borderBottomWidth: 1,
                borderBottomColor: Colors.border,
              }}
              onPress={() => handleEditRankingPoint('redCard')}
            >
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: Colors.text,
                  marginBottom: 4,
                }}>
                  Cartão vermelho direto
                </Text>
                <Text style={{
                  fontSize: 14,
                  color: Colors.error,
                }}>
                  {rankingPoints.redCard} {Math.abs(rankingPoints.redCard) === 1 ? 'ponto' : 'pontos'}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={Colors.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
                paddingLeft: 12,
              }}
              onPress={() => handleEditRankingPoint('ownGoal')}
            >
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: Colors.text,
                  marginBottom: 4,
                }}>
                  Gol contra
                </Text>
                <Text style={{
                  fontSize: 14,
                  color: Colors.error,
                }}>
                  {rankingPoints.ownGoal} {Math.abs(rankingPoints.ownGoal) === 1 ? 'ponto' : 'pontos'}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={Colors.textMuted}
              />
            </TouchableOpacity>
          </Card>
        </ScrollView>
      </View>
    </>
  );
}
