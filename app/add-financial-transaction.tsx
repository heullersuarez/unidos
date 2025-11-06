import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '@/contexts/AppContext';
import Colors from '@/constants/Colors';
import { applyMoneyMask, removeMask, maskDateBR, validateDateBR, brToIsoDate, isoToBrDate } from '@/helpers/mask';

export default function AddFinancialTransactionScreen() {
  const params = useLocalSearchParams();
  const type = (params.type as 'income' | 'expense') || 'income';
  const { addFinancialTransaction } = useApp();

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(isoToBrDate(new Date().toISOString().split('T')[0]));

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

    if (!date) {
      Alert.alert('Erro', 'Por favor, informe a data');
      return;
    }

    if (!validateDateBR(date)) {
      Alert.alert('Erro', 'Por favor, informe uma data válida no formato dd/mm/aaaa');
      return;
    }

    try {
      const newTransaction = {
        type,
        category: (type === 'income' ? 'other' : 'other') as 'other',
        amount: numericAmount,
        description: description.trim(),
        date: new Date(brToIsoDate(date)).toISOString(),
      };

      await addFinancialTransaction(newTransaction);

      Alert.alert(
        'Sucesso',
        `${isIncome ? 'Entrada' : 'Saída'} adicionada com sucesso!`,
        [
          {
            text: 'OK',
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível salvar a transação');
      console.error('Error saving transaction:', error);
    }
  };

  const handleAmountChange = (text: string) => {
    const masked = applyMoneyMask(text);
    setAmount(masked);
  };

  const handleDateChange = (text: string) => {
    const masked = maskDateBR(text);
    setDate(masked);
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

            {/* Data */}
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
                onChangeText={handleDateChange}
                placeholder="dd/mm/aaaa"
                placeholderTextColor="rgba(136, 136, 136, 0.5)"
                keyboardType="numeric"
                maxLength={10}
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
    </>
  );
}
