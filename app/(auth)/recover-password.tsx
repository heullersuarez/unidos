import React, { useState, useRef, useMemo } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView } from 'react-native';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Dialog from '@/components/ui/Dialog';
import { useApp } from '@/contexts/AppContext';
import Colors from '@/constants/Colors';
import { router } from 'expo-router';
import { unmaskDigits } from '@/utils/mask';
import { AuthService } from '@/utils/auth';

function passwordScore(pw: string) {
  const lengthOK = pw.length >= 8;
  const hasLower = /[a-z]/.test(pw);
  const hasUpper = /[A-Z]/.test(pw);
  const hasNumber = /\d/.test(pw);
  const hasSymbol = /[^\da-zA-Z]/.test(pw);
  const checks = [lengthOK, hasLower, hasUpper, hasNumber, hasSymbol];
  const count = checks.filter(Boolean).length;
  return { count, lengthOK, hasLower, hasUpper, hasNumber, hasSymbol };
}

export default function RecoverPasswordScreen() {
  const { players, updatePlayer } = useApp();
  const [step, setStep] = useState<'phone' | 'code' | 'newPassword'>('phone');
  const [cpf, setCpf] = useState('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [errors, setErrors] = useState<{ cpf?: string; phone?: string }>({});
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [recoveryPlayerId, setRecoveryPlayerId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message?: string; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'; onConfirm?: () => void; single?: boolean }>({ visible: false, title: '' });
  
  // Refs para os inputs do código
  const inputRefs = useRef<Array<TextInput | null>>([]);

  const formatCPF = (text: string) => {
    const cleaned = text.replace(/[^\d]/g, '');
    const formatted = AuthService.formatCPF(cleaned);
    setCpf(formatted);
    
    if (errors.cpf && AuthService.validateCPF(cleaned)) {
      setErrors(prev => ({ ...prev, cpf: undefined }));
    }
  };

  const formatPhone = (text: string) => {
    const cleaned = text.replace(/[^\d]/g, '');
    let formatted = cleaned;
    
    if (cleaned.length >= 11) {
      formatted = cleaned.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
    } else if (cleaned.length >= 7) {
      formatted = cleaned.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
    } else if (cleaned.length >= 3) {
      formatted = cleaned.replace(/(\d{2})(\d{0,5})/, '($1) $2');
    }
    
    setPhone(formatted);
    if (errors.phone && unmaskDigits(formatted).length === 11) {
      setErrors(prev => ({ ...prev, phone: undefined }));
    }
  };

  const handleSendPhone = () => {
    const newErrors: { cpf?: string; phone?: string } = {};
    
    const cleanedCpf = cpf.replace(/[^\d]/g, '');
    if (!cleanedCpf) {
      newErrors.cpf = 'CPF é obrigatório';
    } else if (!AuthService.validateCPF(cleanedCpf)) {
      newErrors.cpf = 'CPF inválido';
    }
    
    const phoneDigits = unmaskDigits(phone);
    if (!phoneDigits) {
      newErrors.phone = 'Número de contato é obrigatório';
    } else if (phoneDigits.length !== 11) {
      newErrors.phone = 'Informe um número de celular válido (11 dígitos)';
    }
    
    // Se formato ok, validar existência e correspondência
    if (Object.keys(newErrors).length === 0) {
      const playerByCpf = players.find(p => p.cpf === cleanedCpf);
      const playerByPhone = players.find(p => unmaskDigits(p.phoneNumber || '') === phoneDigits);

      if (!playerByCpf) newErrors.cpf = 'CPF não encontrado';
      if (!playerByPhone) newErrors.phone = 'Telefone não encontrado';

      if (playerByCpf && playerByPhone) {
        if (playerByCpf.id !== playerByPhone.id) {
          // Não pertencem ao mesmo usuário
          setDialog({
            visible: true,
            title: 'Dados não conferem',
            message: 'O CPF e o telefone informados não pertencem ao mesmo jogador.',
            variant: 'destructive',
            single: true,
            onConfirm: () => setDialog({ visible: false, title: '' }),
          });
        } else {
          setRecoveryPlayerId(playerByCpf.id);
          setErrors({});
          setStep('code');
          return;
        }
      }
    }

    setErrors(newErrors);
  };

  const handleCodeChange = (value: string, idx: number) => {
    if (/^\d?$/.test(value)) {
      const newCode = [...code];
      newCode[idx] = value;
      setCode(newCode);
      
      // Auto-focus no próximo input
      if (value && idx < 5) {
        inputRefs.current[idx + 1]?.focus();
      }
      
      // Verificar se todos os dígitos foram preenchidos
      if (newCode.every(c => c.length === 1)) {
        if (newCode.join('') === '555777') {
          setErrors({});
          setStep('newPassword');
        } else {
          setErrors({ cpf: 'Código incorreto' });
        }
      } else {
        setErrors({});
      }
    }
  };
  
  const handleKeyPress = (e: any, idx: number) => {
    // Voltar para o input anterior ao pressionar backspace
    if (e.nativeEvent.key === 'Backspace' && !code[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const score = useMemo(() => passwordScore(newPassword), [newPassword]);
  const strength = useMemo(() => {
    const s = score.count;
    if (s >= 5) return { label: 'Muito forte', color: Colors.success, width: '100%' };
    if (s === 4) return { label: 'Forte', color: Colors.success, width: '80%' };
    if (s === 3) return { label: 'Média', color: Colors.warning, width: '60%' };
    if (s === 2) return { label: 'Fraca', color: '#ff8844', width: '40%' };
    if (s === 1) return { label: 'Muito fraca', color: Colors.error, width: '20%' };
    return { label: 'Muito fraca', color: Colors.error, width: '10%' };
  }, [score]);

  // Tornar os requisitos mais rígidos: exigir TODOS os critérios além do tamanho
  const pwValid = score.lengthOK && score.hasLower && score.hasUpper && score.hasNumber && score.hasSymbol;
  const matchValid = newPassword.length > 0 && newPassword === confirmPassword;
  const canSubmit = pwValid && matchValid;

  const handleSetNewPassword = async () => {
    if (!canSubmit) return;
    try {
      if (recoveryPlayerId) {
        await updatePlayer(recoveryPlayerId, { password: newPassword, mustChangePassword: false });
      }
      setDialog({
        visible: true,
        title: 'Senha alterada',
        message: 'Sua senha foi alterada com sucesso.',
        variant: 'success',
        single: true,
        onConfirm: () => {
          setDialog({ visible: false, title: '' });
          router.replace('/(auth)/login');
        },
      });
    } catch (e) {
      setDialog({
        visible: true,
        title: 'Erro',
        message: 'Não foi possível atualizar a senha. Tente novamente.',
        variant: 'destructive',
        single: true,
        onConfirm: () => setDialog({ visible: false, title: '' }),
      });
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <Dialog
        visible={dialog.visible}
        title={dialog.title}
        message={dialog.message}
        variant={dialog.variant}
        confirmText="OK"
        cancelText="Cancelar"
        singleButton={dialog.single}
        onConfirm={dialog.onConfirm}
        onCancel={() => setDialog({ visible: false, title: '' })}
      />
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          padding: 24,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
      {step === 'phone' && (
        <>
          <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 8, color: Colors.text }}>Recuperar senha</Text>
          <Text style={{ color: Colors.textSecondary, marginBottom: 16 }}>
            Informe seu cpf e telefone. Enviaremos um código por SMS para seguir com a recuperação da sua senha.
          </Text>
          <Input
            label="CPF *"
            value={cpf}
            onChangeText={formatCPF}
            placeholder="000.000.000-00"
            keyboardType="numeric"
            maxLength={14}
            leftIcon="person-outline"
            error={errors.cpf}
            success={!errors.cpf && cpf.length > 0 && AuthService.validateCPF(cpf.replace(/[^\d]/g, ''))}
          />
          <Input
            label="Telefone *"
            value={phone}
            onChangeText={formatPhone}
            placeholder="(11) 99999-9999"
            keyboardType="phone-pad"
            maxLength={15}
            leftIcon="call-outline"
            error={errors.phone}
            success={!errors.phone && unmaskDigits(phone).length === 11}
            onBlur={() => {
              const phoneDigits = unmaskDigits(phone);
              if (!phoneDigits) {
                setErrors(prev => ({ ...prev, phone: 'Número de contato é obrigatório' }));
              } else if (phoneDigits.length !== 11) {
                setErrors(prev => ({ ...prev, phone: 'Informe um número de celular válido (11 dígitos)' }));
              }
            }}
          />
          <Button title="Enviar" onPress={handleSendPhone} style={{ marginTop: 16 }} />
        </>
      )}
      {step === 'code' && (
        <>
          <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 8, color: Colors.text, textAlign: 'center' }}>Digite o código SMS</Text>
          <Text style={{ color: Colors.textSecondary, marginBottom: 32, textAlign: 'center', fontSize: 14 }}>
            Enviamos um código de 6 dígitos para seu celular
          </Text>
          <View style={styles.codeContainer}>
            {code.map((digit, idx) => (
              <TextInput
                key={idx}
                ref={(ref) => { inputRefs.current[idx] = ref; }}
                style={[
                  styles.codeInput,
                  digit ? styles.codeInputFilled : {},
                  errors.cpf && code.every(c => c.length === 1) ? styles.codeInputError : {}
                ]}
                value={digit}
                onChangeText={(value) => handleCodeChange(value, idx)}
                onKeyPress={(e) => handleKeyPress(e, idx)}
                keyboardType="number-pad"
                maxLength={1}
                selectTextOnFocus
                autoFocus={idx === 0}
              />
            ))}
          </View>
          <View style={{ height: 40, justifyContent: 'center', marginTop: 16 }}>
            {errors.cpf ? (
              <Text style={{ color: Colors.error, textAlign: 'center' }}>{errors.cpf}</Text>
            ) : null}
          </View>
          <Text style={{ color: Colors.primary, textAlign: 'center', marginTop: 8, fontSize: 14 }}>Reenviar código</Text>
        </>
      )}
      {step === 'newPassword' && (
        <>
          <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 8, color: Colors.text, textAlign: 'center' }}>Defina sua nova senha</Text>
          <Text style={{ color: Colors.textSecondary, marginBottom: 24, textAlign: 'center', fontSize: 14 }}>
            Crie uma senha forte para proteger sua conta
          </Text>

          <Input
            label="Nova senha"
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="Digite a nova senha"
            secureTextEntry={!showPassword}
            leftIcon="lock-closed-outline"
            rightIcon={showPassword ? 'eye-off-outline' : 'eye-outline'}
            onRightIconPress={() => setShowPassword(!showPassword)}
            success={newPassword.length > 0 && pwValid}
          />

          {/* Strength meter */}
          <View style={{ marginTop: -8, marginBottom: 12 }}>
            <View style={{ height: 8, backgroundColor: Colors.border, borderRadius: 8, overflow: 'hidden' }}>
              <View style={{ height: 8, width: strength.width as any, backgroundColor: strength.color }} />
            </View>
            <Text style={{ marginTop: 6, color: Colors.textSecondary, fontSize: 12 }}>Força: {strength.label}</Text>
            <View style={{ marginTop: 8 }}>
              <Text style={{ color: score.lengthOK ? Colors.success : Colors.textSecondary, fontSize: 12 }}>• 8+ caracteres</Text>
              <Text style={{ color: score.hasLower ? Colors.success : Colors.textSecondary, fontSize: 12 }}>• Letras minúsculas</Text>
              <Text style={{ color: score.hasUpper ? Colors.success : Colors.textSecondary, fontSize: 12 }}>• Letras maiúsculas</Text>
              <Text style={{ color: score.hasNumber ? Colors.success : Colors.textSecondary, fontSize: 12 }}>• Números</Text>
              <Text style={{ color: score.hasSymbol ? Colors.success : Colors.textSecondary, fontSize: 12 }}>• Símbolos</Text>
            </View>
          </View>

          <Input
            label="Confirmar nova senha"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Repita a senha"
            secureTextEntry={!showConfirm}
            leftIcon="lock-closed-outline"
            rightIcon={showConfirm ? 'eye-off-outline' : 'eye-outline'}
            onRightIconPress={() => setShowConfirm(!showConfirm)}
            error={confirmPassword.length > 0 && newPassword !== confirmPassword ? 'As senhas não coincidem' : undefined}
            success={confirmPassword.length > 0 && newPassword === confirmPassword}
          />

          <Button title="Salvar nova senha" onPress={handleSetNewPassword} disabled={!canSubmit} style={{ marginTop: 16 }} />
        </>
      )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  codeContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 20,
  },
  codeInput: {
    width: 48,
    height: 60,
    backgroundColor: '#252d3d',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#3a4556',
    color: '#fff',
    fontSize: 28,
    fontWeight: '600',
    textAlign: 'center',
  },
  codeInputFilled: {
    borderColor: Colors.primary,
    backgroundColor: '#2a3444',
  },
  codeInputError: {
    borderColor: Colors.error,
  },
});
