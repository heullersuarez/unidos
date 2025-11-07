import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import Dialog from '@/components/ui/Dialog';
import Colors from '@/constants/Colors';
import { ReceiptAttachment } from '@/types';

interface MonthlyPaymentDialogProps {
  visible: boolean;
  playerName: string;
  month: string;
  year: number;
  amount: number;
  onConfirm: (paymentMethod: 'dinheiro' | 'pix', receipt?: ReceiptAttachment) => void;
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
  const [paymentMethod, setPaymentMethod] = useState<'dinheiro' | 'pix'>('dinheiro');
  const [receipt, setReceipt] = useState<ReceiptAttachment | undefined>();

  const handlePickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (permissionResult.granted === false) {
      alert('É necessário permitir acesso à galeria de fotos!');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setReceipt({
        uri: asset.uri,
        mimeType: (asset as any).mimeType,
        name: (asset as any).fileName,
        kind: 'image',
      });
    }
  };

  const handlePickDocument = async () => {
    try {
      const result: any = await DocumentPicker.getDocumentAsync({
        multiple: false,
        copyToCacheDirectory: true,
        type: '*/*',
      });
      // New API (SDK 53+): { canceled: boolean, assets: [...] }
      if ('canceled' in result && result.canceled) return;
      // Legacy API: { type: 'cancel' | 'success', ... }
      if ('type' in result && result.type === 'cancel') return;

      const asset = result.assets?.[0] ?? result;
      if (!asset || !asset.uri) return;
      setReceipt({
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType,
        kind: 'document',
      });
    } catch (e) {
      console.warn('Falha ao selecionar documento', e);
    }
  };

  const handleConfirm = () => {
    onConfirm(paymentMethod, receipt);
    resetState();
  };

  const handleCancel = () => {
    onCancel();
    resetState();
  };

  const resetState = () => {
    setPaymentMethod('dinheiro');
    setReceipt(undefined);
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
      title="Confirmar Pagamento"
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
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 14, color: Colors.textSecondary }}>Período:</Text>
              <Text style={{ fontSize: 14, color: Colors.text, fontWeight: '600' }}>
                {monthNames[month]} de {year}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 14, color: Colors.textSecondary }}>Valor:</Text>
              <Text style={{ fontSize: 16, color: Colors.primary, fontWeight: 'bold' }}>
                {formatCurrency(amount)}
              </Text>
            </View>
          </View>

          {/* Método de Pagamento */}
          <View style={{ gap: 8 }}>
            <Text style={{ fontSize: 14, color: Colors.text, fontWeight: '600' }}>
              Método de Pagamento
            </Text>
            
            <TouchableOpacity
              onPress={() => setPaymentMethod('dinheiro')}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                padding: 12,
                backgroundColor: paymentMethod === 'dinheiro' ? Colors.primary + '20' : Colors.surface,
                borderRadius: 8,
                borderWidth: 2,
                borderColor: paymentMethod === 'dinheiro' ? Colors.primary : 'transparent',
              }}
            >
              <View style={{
                width: 20,
                height: 20,
                borderRadius: 10,
                borderWidth: 2,
                borderColor: paymentMethod === 'dinheiro' ? Colors.primary : Colors.textSecondary,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                {paymentMethod === 'dinheiro' && (
                  <View style={{
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: Colors.primary,
                  }} />
                )}
              </View>
              <Ionicons name="cash-outline" size={24} color={Colors.text} />
              <Text style={{ fontSize: 16, color: Colors.text }}>Dinheiro</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setPaymentMethod('pix')}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                padding: 12,
                backgroundColor: paymentMethod === 'pix' ? Colors.primary + '20' : Colors.surface,
                borderRadius: 8,
                borderWidth: 2,
                borderColor: paymentMethod === 'pix' ? Colors.primary : 'transparent',
              }}
            >
              <View style={{
                width: 20,
                height: 20,
                borderRadius: 10,
                borderWidth: 2,
                borderColor: paymentMethod === 'pix' ? Colors.primary : Colors.textSecondary,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                {paymentMethod === 'pix' && (
                  <View style={{
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: Colors.primary,
                  }} />
                )}
              </View>
              <Ionicons name="qr-code-outline" size={24} color={Colors.text} />
              <Text style={{ fontSize: 16, color: Colors.text }}>PIX</Text>
            </TouchableOpacity>
          </View>

          {/* Comprovante (apenas para PIX) */}
          {paymentMethod === 'pix' && (
            <View style={{ gap: 8 }}>
              <Text style={{ fontSize: 14, color: Colors.text, fontWeight: '600' }}>
                Comprovante (opcional)
              </Text>
              
              {receipt ? (
                <View style={{ gap: 8 }}>
                  {receipt.kind === 'image' ? (
                    <Image
                      source={{ uri: receipt.uri }}
                      style={{ width: '100%', height: 200, borderRadius: 8 }}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                      padding: 12,
                      backgroundColor: Colors.surface,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: Colors.border,
                    }}>
                      <Ionicons name="document-text-outline" size={20} color={Colors.text} />
                      <Text style={{ flex: 1, fontSize: 14, color: Colors.text }} numberOfLines={1}>
                        {receipt.name || 'Documento selecionado'}
                      </Text>
                    </View>
                  )}
                  <TouchableOpacity
                    onPress={() => setReceipt(undefined)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      padding: 12,
                      backgroundColor: Colors.error + '20',
                      borderRadius: 8,
                    }}
                  >
                    <Ionicons name="trash-outline" size={20} color={Colors.error} />
                    <Text style={{ fontSize: 14, color: Colors.error, fontWeight: '600' }}>
                      Remover Comprovante
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <TouchableOpacity
                    onPress={handlePickImage}
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      padding: 14,
                      backgroundColor: Colors.surface,
                      borderRadius: 8,
                      borderWidth: 2,
                      borderColor: Colors.textSecondary + '40',
                      borderStyle: 'dashed',
                    }}
                  >
                    <Ionicons name="image-outline" size={20} color={Colors.textSecondary} />
                    <Text style={{ fontSize: 14, color: Colors.textSecondary }}>Imagem</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handlePickDocument}
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      padding: 14,
                      backgroundColor: Colors.surface,
                      borderRadius: 8,
                      borderWidth: 2,
                      borderColor: Colors.textSecondary + '40',
                      borderStyle: 'dashed',
                    }}
                  >
                    <Ionicons name="document-outline" size={20} color={Colors.textSecondary} />
                    <Text style={{ fontSize: 14, color: Colors.textSecondary }}>Documento</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}

        </View>
      }
    />
  );
}
