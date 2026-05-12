import React from 'react';
import { View, Text } from 'react-native';
import Dialog from '@/components/ui/Dialog';
import Colors from '@/constants/Colors';

interface MonthlyPaymentDialogProps {
  visible: boolean;
  playerName: string;
  month: string;
  year: number;
  amount: number;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function MonthlyPaymentDialog({
  visible,
  playerName,
  month,
  year,
  amount,
  onConfirm,
  onCancel,
}: MonthlyPaymentDialogProps) {
  const handleConfirm = () => {
    onConfirm();
  };

  const handleCancel = () => {
    onCancel();
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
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

  return (
    <Dialog
      visible={visible}
      onCancel={handleCancel}
      onConfirm={handleConfirm}
      confirmText="Confirmar"
      cancelText="Cancelar"
      title="Confirmar pagamento"
      content={
        <View style={{ gap: 20 }}>
          {/* Informações do Pagamento */}
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 14, color: Colors.textSecondary }}>Jogador:</Text>
              <Text style={{ fontSize: 14, color: Colors.text, fontWeight: '600' }}>
                {playerName}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <Text style={{ fontSize: 14, color: Colors.textSecondary }}>Período:</Text>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontSize: 16, color: Colors.text, fontWeight: '700' }}>
                  {monthNames[month]}
                </Text>
                <Text style={{ fontSize: 12, color: Colors.textSecondary }}>
                  {year}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 14, color: Colors.textSecondary }}>Valor:</Text>
              <Text style={{ fontSize: 16, color: Colors.primary, fontWeight: 'bold' }}>
                {formatCurrency(amount)}
              </Text>
            </View>
          </View>
        </View>
      }
    />
  );
}
