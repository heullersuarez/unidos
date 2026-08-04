import React, { useState, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '@/contexts/AppContext';
import { FinancialTransaction } from '@/types';
import Colors from '@/constants/Colors';
import { applyMoneyMask, removeMask, maskDateBR, validateDateBR, brToIsoDate, isoToBrDate } from '@/helpers/mask';
import Dialog from '@/components/ui/Dialog';
import { ApiError, generateRequestId } from '@/utils/api';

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
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const savingRef = useRef(false);
  const requestIdRef = useRef<string | null>(null);

  const showSuccess = (message: string, onDone?: () => void) => {
    setSuccessMessage(message);
    onDone?.();
  };

  const [errors, setErrors] = useState({
    description: '',
    amount: '' });

  // Tipo (select) do lançamento
  const [transactionKind, setTransactionKind] = useState<'sponsorship' | 'raffle' | 'simple' | 'other'>('simple');
  const [showKindOptions, setShowKindOptions] = useState(false);
  // Status do lançamento (Pendente | Finalizada) - padrão Finalizada
  const [transactionStatus, setTransactionStatus] = useState<'pending' | 'finished'>('finished');
  const [showStatusOptions, setShowStatusOptions] = useState(false);

  const isIncome = type === 'income';

  const handleSave = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    // Reset errors
    setErrors({
      description: '',
      amount: '' });

    // Validate fields
    let hasError = false;
    const newErrors = { description: '', amount: '' };

    if (!description.trim()) {
      newErrors.description = 'Por favor, informe a descrição';
      hasError = true;
    }

    if (!amount.trim()) {
      newErrors.amount = 'Por favor, informe o valor';
      hasError = true;
    } else {
      const numericAmount = parseFloat(removeMask(amount));
      if (isNaN(numericAmount) || numericAmount <= 0) {
        newErrors.amount = 'Por favor, informe um valor válido';
        hasError = true;
      }
    }

    if (hasError) {
      setErrors(newErrors);
      savingRef.current = false;
      return;
    }

    try {
      const numericAmount = parseFloat(removeMask(amount));
      // requestId estável por tentativa de save (retries/re-tap usam o mesmo id)
      if (!requestIdRef.current) {
        requestIdRef.current = generateRequestId();
      }
      const newTransaction = {
        type,
        category: transactionKind as FinancialTransaction['category'],
        amount: numericAmount,
        description: description.trim(),
        status: transactionStatus,
        // Data/hora fixa nesta tentativa (não muda em retry)
        date: new Date().toISOString(),
        requestId: requestIdRef.current,
      } as Omit<FinancialTransaction, 'id' | 'createdAt' | 'updatedAt'> & { requestId: string };

      await addFinancialTransaction(newTransaction);
      requestIdRef.current = null;
      router.replace({
        pathname: '/(tabs)/financial',
        params: {
          success: `${isIncome ? 'Entrada' : 'Saída'} adicionada com sucesso!` } });
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Não foi possível salvar a transação. Verifique a conexão e tente novamente.';
      setErrorMessage(message);
      console.error('Error saving transaction:', error);
    } finally {
      savingRef.current = false;
    }
  };

  const handleAmountChange = (text: string) => {
    // Mudança de campos = nova operação lógica
    requestIdRef.current = null;
    const masked = applyMoneyMask(text);
    setAmount(masked);
    // Clear amount error when user types valid number
    if (errors.amount && masked.trim()) {
      const numericAmount = parseFloat(removeMask(masked));
      if (!isNaN(numericAmount) && numericAmount > 0) {
        setErrors(prev => ({ ...prev, amount: '' }));
      }
    }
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
          gap: 16 }}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>

          <Text style={{
            fontSize: 24,
            fontWeight: 'bold',
            color: Colors.text,
            flex: 1 }}>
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
            gap: 20 }}>
            {/* Descrição */}
            <View>
              <Text style={{
                fontSize: 14,
                fontWeight: '600',
                color: Colors.text,
                marginBottom: 8 }}>
                {isIncome ? 'Entrada' : 'Saída'}
              </Text>
              <TextInput
                value={description}
                onChangeText={(text) => {
                  requestIdRef.current = null;
                  setDescription(text);
                  // Clear description error when user types
                  if (errors.description && text.trim()) {
                    setErrors(prev => ({ ...prev, description: '' }));
                  }
                }}
                placeholder={'Descreva brevemente'}
                placeholderTextColor="rgba(136, 136, 136, 0.5)"
                style={{
                  backgroundColor: Colors.background,
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  color: Colors.text,
                  borderWidth: 1,
                  borderColor: errors.description ? '#EF4444' : Colors.border }}
              />
              {errors.description ? (
                <Text style={{
                  fontSize: 12,
                  color: '#EF4444',
                  marginTop: 4 }}>
                  {errors.description}
                </Text>
              ) : null}
            </View>

            {isIncome && (
              <>
                {/* Tipo */}
                <View>
                  <Text style={{
                    fontSize: 14,
                    fontWeight: '600',
                    color: Colors.text,
                    marginBottom: 8 }}>
                    Tipo
                  </Text>
                  <TouchableOpacity
                    onPress={() => setShowKindOptions(prev => !prev)}
                    style={{
                      backgroundColor: Colors.background,
                      borderRadius: 12,
                      padding: 16,
                      borderWidth: 1,
                      borderColor: Colors.border }}
                  >
                    <Text style={{ color: Colors.text, fontSize: 16 }}>{
                      transactionKind === 'simple' ? 'Simples' 
                      : transactionKind === 'raffle' ? 'Rifa'
                      : transactionKind === 'sponsorship' ? 'Patrocínio'
                      : 'Outro'
                    }</Text>
                  </TouchableOpacity>

                  {showKindOptions ? (
                    <View style={{
                      marginTop: 8,
                      backgroundColor: Colors.surface,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: Colors.border,
                      overflow: 'hidden' }}>
                      {[
                        { label: 'Simples', value: 'simple' },
                        { label: 'Patrocínio', value: 'sponsorship' },
                        { label: 'Rifa', value: 'raffle' },
                        { label: 'Outro', value: 'other' },
                      ].map((opt) => (
                        <TouchableOpacity
                          key={opt.value}
                          onPress={() => { setTransactionKind(opt.value as any); setShowKindOptions(false); }}
                          style={{ padding: 12, borderBottomWidth: 1, borderBottomColor: Colors.border }}
                        >
                          <Text style={{ color: Colors.text }}>{opt.label}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  ) : null}
                </View>
              </>
            )}

            {/* Status */}
            <View>
              <Text style={{
                fontSize: 14,
                fontWeight: '600',
                color: Colors.text,
                marginBottom: 8 }}>
                Status
              </Text>
              <TouchableOpacity
                onPress={() => setShowStatusOptions(prev => !prev)}
                style={{
                  backgroundColor: Colors.background,
                  borderRadius: 12,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: Colors.border }}
              >
                <Text style={{ color: Colors.text, fontSize: 16 }}>{
                  transactionStatus === 'finished' ? 'Finalizada' : 'Pendente'
                }</Text>
              </TouchableOpacity>

              {showStatusOptions ? (
                <View style={{
                  marginTop: 8,
                  backgroundColor: Colors.surface,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: Colors.border,
                  overflow: 'hidden' }}>
                  {[
                    { label: 'Finalizada', value: 'finished' },
                    { label: 'Pendente', value: 'pending' },
                  ].map((opt) => (
                    <TouchableOpacity
                      key={opt.value}
                      onPress={() => { setTransactionStatus(opt.value as any); setShowStatusOptions(false); }}
                      style={{ padding: 12, borderBottomWidth: 1, borderBottomColor: Colors.border }}
                    >
                      <Text style={{ color: Colors.text }}>{opt.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : null}
            </View>

            {/* Valor */}
            <View>
              <Text style={{
                fontSize: 14,
                fontWeight: '600',
                color: Colors.text,
                marginBottom: 8 }}>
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
                  borderColor: errors.amount ? '#EF4444' : Colors.border }}
              />
              {errors.amount ? (
                <Text style={{
                  fontSize: 12,
                  color: '#EF4444',
                  marginTop: 4 }}>
                  {errors.amount}
                </Text>
              ) : null}
            </View>


            {/* Data (desabilitada) */}
            <View>
              <Text style={{
                fontSize: 14,
                fontWeight: '600',
                color: Colors.text,
                marginBottom: 8 }}>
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
                  borderColor: Colors.border }}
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
              marginTop: 24 }}
          >
            <Text style={{
              fontSize: 16,
              fontWeight: 'bold',
              color: Colors.background }}>
              Salvar
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      <Dialog
        visible={!!errorMessage}
        title="Erro"
        message={errorMessage ?? ''}
        variant="destructive"
        singleButton
        onConfirm={() => setErrorMessage(null)}
        onCancel={() => setErrorMessage(null)}
      />

      <Dialog
        visible={!!successMessage}
        title="Sucesso"
        message={successMessage ?? ''}
        variant="success"
        singleButton
        onConfirm={() => setSuccessMessage(null)}
        onCancel={() => setSuccessMessage(null)}
      />
    </>
  );
}
