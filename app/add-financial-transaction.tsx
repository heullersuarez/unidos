import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '@/contexts/AppContext';
import Colors from '@/constants/Colors';
import { applyMoneyMask, removeMask, maskDateBR, validateDateBR, brToIsoDate, isoToBrDate } from '@/helpers/mask';
import Dialog from '@/components/ui/Dialog';

export default function AddFinancialTransactionScreen() {
  const params = useLocalSearchParams();
  const type = (params.type as 'income' | 'expense') || 'income';
  const { addFinancialTransaction } = useApp();

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  // Mostrar apenas a data atual (sem horário) desabilitada no formulário
  const formatDateBR = (d: Date) => {
    const pad = (n: number) => n.toString().padStart(2, '0');
    const day = pad(d.getDate());
    const month = pad(d.getMonth() + 1);
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  };
  const [date, setDate] = useState(formatDateBR(new Date()));
  const [successVisible, setSuccessVisible] = useState(false);

  const isIncome = type === 'income';

  const handleSave = async () => {
    if (!description.trim()) {
      Alert.alert('Erro', 'Por favor, informe a descrição');
      return;
    }

    if (!amount.trim()) {
      Alert.alert('Erro', 'Por favor, informe o valor');
      return;
    }

    const numericAmount = parseFloat(removeMask(amount));
    if (isNaN(numericAmount) || numericAmount <= 0) {
      Alert.alert('Erro', 'Por favor, informe um valor válido');
      return;
    }

    try {
      const newTransaction = {
        type,
        category: (type === 'income' ? 'other' : 'other') as 'other',
        amount: numericAmount,
        description: description.trim(),
        // Data/hora sempre atuais com horário salvo no banco
        date: new Date().toISOString(),
      };

      await addFinancialTransaction(newTransaction);
      setSuccessVisible(true);
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível salvar a transação');
      console.error('Error saving transaction:', error);
    }
  };

  const handleAmountChange = (text: string) => {
    const masked = applyMoneyMask(text);
    setAmount(masked);
  };

  // Campo de data está desabilitado, sem edição pelo usuário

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
            {isIncome ? 'Nova entrada' : 'Nova saída'}
          </Text>
        </View>

        {/* Form */}
        <ScrollView 
          style={{ flex: 1 }} 
          contentContainerStyle={{ padding: 16 }}
          showsVerticalScrollIndicator={false}
        >
          <View style={{
            backgroundColor: Colors.surface,
            borderRadius: 16,
            padding: 16,
            gap: 20,
          }}>
            {/* Descrição */}
            <View>
              <Text style={{
                fontSize: 14,
                fontWeight: '600',
                color: Colors.text,
                marginBottom: 8,
              }}>
                {isIncome ? 'Entrada' : 'Saída'}
              </Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder={'Descreva brevemente'}
                placeholderTextColor="rgba(136, 136, 136, 0.5)"
                style={{
                  backgroundColor: Colors.background,
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  color: Colors.text,
                  borderWidth: 1,
                  borderColor: Colors.border,
                }}
              />
            </View>

            {/* Valor */}
            <View>
              <Text style={{
                fontSize: 14,
                fontWeight: '600',
                color: Colors.text,
                marginBottom: 8,
              }}>
                Valor
              </Text>
              <TextInput
                value={amount}
                onChangeText={handleAmountChange}
                placeholder="R$ 0,00"
                placeholderTextColor="rgba(136, 136, 136, 0.5)"
                keyboardType="numeric"
                style={{
                  backgroundColor: Colors.background,
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  color: Colors.text,
                  borderWidth: 1,
                  borderColor: Colors.border,
                }}
              />
            </View>

            {/* Data (desabilitada) */}
            <View>
              <Text style={{
                fontSize: 14,
                fontWeight: '600',
                color: Colors.text,
                marginBottom: 8,
              }}>
                Data
              </Text>
              <TextInput
                value={date}
                editable={false}
                selectTextOnFocus={false}
                placeholder="dd/mm/aaaa"
                placeholderTextColor="rgba(136, 136, 136, 0.5)"
                style={{
                  backgroundColor: Colors.background,
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  color: Colors.text,
                  borderWidth: 1,
                  borderColor: Colors.border,
                }}
              />
            </View>
          </View>

          {/* Botão Salvar */}
          <TouchableOpacity
            onPress={handleSave}
            style={{
              backgroundColor: Colors.primary,
              borderRadius: 12,
              padding: 16,
              alignItems: 'center',
              marginTop: 24,
            }}
          >
            <Text style={{
              fontSize: 16,
              fontWeight: 'bold',
              color: Colors.background,
            }}>
              Salvar
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Success Dialog */}
      <Dialog
        visible={successVisible}
        title="Sucesso"
        message={`${isIncome ? 'Entrada' : 'Saída'} adicionada com sucesso!`}
        variant="success"
        singleButton
        confirmText="OK"
        onConfirm={() => { setSuccessVisible(false); router.back(); }}
        onCancel={() => { setSuccessVisible(false); router.back(); }}
      />
    </>
  );
}
