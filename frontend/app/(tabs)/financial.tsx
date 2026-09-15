import React, { useState, useMemo, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Dimensions, Platform, Image } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons, Octicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useApp } from '@/contexts/AppContext';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, eachMonthOfInterval, startOfYear, endOfYear } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import Colors from '@/constants/Colors';
import { router, useLocalSearchParams } from 'expo-router';
import Dialog from '@/components/ui/Dialog';
import Input from '@/components/ui/Input';
import Svg, { Path, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';
import { displayName } from '@/helpers/player';
import { maskCPF, maskDateBR, validateDateBR, brToIsoDate } from '@/helpers/mask';
import { Skeleton, SkeletonFinancialCard } from '@/components/Skeleton';

type Period = 'monthly' | 'annual';

interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: 'income' | 'expense';
  date: string;
  category?: string;
  status?: 'pending' | 'finished';
  playerId?: string;
}

interface PendingMonthlyListItem {
  id: string;
  playerId: string;
  playerName: string;
  month: string;
  year: number;
  amount: number;
  paid: boolean;
  paidAt?: string;
  isOverdue: boolean;
}

interface ConfirmDialogState {
  visible: boolean;
  title: string;
  message: string;
  onConfirm?: () => Promise<void> | void;
}

type RecordCategoryFilter = 'all' | 'novos' | 'veteranos';
type RecordTypeFilter = 'all' | 'income' | 'expense';

const FIRST_MONTH_WITH_MONTHLY_FEES = 6;

const RECORD_CATEGORY_OPTIONS: Array<{ key: RecordCategoryFilter; label: string }> = [
  { key: 'all', label: 'Todas' },
  { key: 'novos', label: '+Novos' },
  { key: 'veteranos', label: 'Veteranos' },
];

const RECORD_TYPE_OPTIONS: Array<{ key: RecordTypeFilter; label: string }> = [
  { key: 'all', label: 'Todos' },
  { key: 'income', label: 'Entradas' },
  { key: 'expense', label: 'Saídas' },
];

interface FinancialHistoryRecord {
  id: string;
  recordType: 'income' | 'expense';
  playerName: string;
  playerCpf: string;
  playerCategory: 'novos' | 'veteranos' | 'none';
  description: string;
  amount: number;
  dateIso: string;
  status: string;
}

export default function FinancialScreen() {
  const params = useLocalSearchParams<{ success?: string }>();
  const RECORDS_PAGE_SIZE = 10;
  const {
    user,
    players,
    financialTransactions = [],
    monthlyPayments = [],
    suspensions = [],
    settings,
    updateFinancialTransaction,
    updateMonthlyPayment,
    addMonthlyPayment,
    refreshData } = useApp();
  const [period, setPeriod] = useState<Period>('monthly');
  const [showPendingDialog, setShowPendingDialog] = useState(false);
  const monthlyFeeAmount = settings.monthlyFeeAmount;
  const cardValues = settings.cardValues;
  const [isLoading, setIsLoading] = useState(false);
  const [processingKey, setProcessingKey] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoDialog, setInfoDialog] = useState<{ title: string; message: string } | null>(null);
  const [paidSearchQuery, setPaidSearchQuery] = useState('');
  const [selectedPaidPlayerId, setSelectedPaidPlayerId] = useState<string | null>(null);
  const [recordsSearchQuery, setRecordsSearchQuery] = useState('');
  const [recordsCategoryFilter, setRecordsCategoryFilter] = useState<RecordCategoryFilter>('all');
  const [recordsTypeFilter, setRecordsTypeFilter] = useState<RecordTypeFilter>('all');
  const [recordsStartDate, setRecordsStartDate] = useState('');
  const [recordsEndDate, setRecordsEndDate] = useState('');
  const [recordsCurrentPage, setRecordsCurrentPage] = useState(1);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>({
    visible: false,
    title: '',
    message: '' });
  const unidosLogoUri = useMemo(() => Image.resolveAssetSource(require('../../assets/images/logo.png')).uri, []);

  const showSuccess = (message: string, onDone?: () => void) => {
    setSuccessMessage(message);
    onDone?.();
  };

  useEffect(() => {
    if (params.success) {
      showSuccess(String(params.success));
    }
  }, [params.success]);

  const closeConfirmDialog = () => {
    setConfirmDialog({ visible: false, title: '', message: '' });
  };

  const openConfirmDialog = (
    title: string,
    message: string,
    onConfirm: () => Promise<void> | void,
  ) => {
    setConfirmDialog({ visible: true, title, message, onConfirm });
  };

  const handleConfirmDialog = async () => {
    const action = confirmDialog.onConfirm;
    closeConfirmDialog();
    if (action) await action();
  };

  const confirmPendingTransaction = async (transaction: Transaction) => {
    try {
      setProcessingKey(`tx-${transaction.id}`);
      await updateFinancialTransaction(transaction.id, { status: 'finished' });
      await refreshData();
      showSuccess('Pagamento confirmado com sucesso!');
    } catch (error) {
      setErrorMessage('Não foi possível confirmar o pagamento.');
    } finally {
      setProcessingKey(null);
    }
  };

  const confirmPendingMonthlyPayment = async (payment: PendingMonthlyListItem) => {
    try {
      setProcessingKey(`mp-${payment.id || `${payment.playerId}-${payment.year}-${payment.month}`}`);

      if (payment.id) {
        await updateMonthlyPayment(payment.id, { paid: true });
        await refreshData();
        showSuccess('Pagamento confirmado com sucesso!');
        return;
      }

      await addMonthlyPayment({
        playerId: payment.playerId,
        month: payment.month,
        year: payment.year,
        amount: payment.amount,
        paid: true });
      await refreshData();
      showSuccess('Pagamento confirmado com sucesso!');
    } catch (error) {
      setErrorMessage('Não foi possível confirmar o pagamento da mensalidade.');
    } finally {
      setProcessingKey(null);
    }
  };

  const requestConfirmTransaction = (transaction: Transaction) => {
    const verb = transaction.type === 'income' ? 'recebimento' : 'pagamento';
    openConfirmDialog(
      'Confirmar movimentação',
      `Deseja confirmar o ${verb} de ${formatCurrency(getCurrentAmount(transaction))}?`,
      () => confirmPendingTransaction(transaction),
    );
  };

  const requestConfirmMonthlyPayment = (payment: PendingMonthlyListItem) => {
    openConfirmDialog(
      'Confirmar mensalidade',
      `Deseja confirmar a mensalidade de ${payment.playerName} (${payment.month}/${payment.year}) no valor de ${formatCurrency(payment.amount)}?`,
      () => confirmPendingMonthlyPayment(payment),
    );
  };

  // Helper para detectar tipo de cartão pela descrição
  const getCardTypeFromDescription = (description: string): 'yellow' | 'red' | 'blue' | null => {
    if (typeof description !== 'string') return null;
    const desc = description.toLowerCase();
    if (desc.includes('cartão amarelo')) return 'yellow';
    if (desc.includes('cartão vermelho')) return 'red';
    if (desc.includes('cartão azul')) return 'blue';
    return null;
  };

  // Helper para obter o valor atual de uma transação (usa valor configurado para cartões pendentes)
  const getCurrentAmount = (transaction: Transaction): number => {
    if (transaction.status === 'pending') {
      const cardType = getCardTypeFromDescription(transaction.description);
      if (cardType) {
        return cardValues[cardType];
      }
    }
    return transaction.amount;
  };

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

    // Entradas: apenas finalizadas ou sem status (excluir pendentes)
    const income = transactions
      .filter(t => t.type === 'income' && (t.status !== 'pending'))
      .reduce((sum, t) => sum + t.amount, 0);

    // Saídas: apenas finalizadas ou sem status (excluir pendentes)
    const expenses = transactions
      .filter(t => t.type === 'expense' && (t.status !== 'pending'))
      .reduce((sum, t) => sum + t.amount, 0);

    const balance = income - expenses;

    // Calcular valor pendente: mensalidades não pagas + entradas pendentes - saídas pendentes
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    
    // Filtrar jogadores ativos (não suspensos)
    const suspendedPlayerIds = new Set(suspensions.map(s => s.playerId));
    const activePlayers = players.filter(p => !suspendedPlayerIds.has(p.id));
    
    // Criar mapa de pagamentos existentes
    const paymentsMap = new Map<string, typeof monthlyPayments[0]>();
    monthlyPayments.forEach(payment => {
      const key = `${payment.playerId}-${payment.year}-${payment.month}`;
      paymentsMap.set(key, payment);
    });
    
    // Calcular mensalidades pendentes (inclui atrasados) para todos os jogadores ativos
    let pendingMonthly = 0;
    activePlayers.forEach(player => {
      // Considera meses desde a admissao do jogador no ano atual ate o mes corrente.
      const joinedAt = new Date(player.admissionDate);
      const startMonth = Math.max(
        joinedAt.getFullYear() === currentYear ? joinedAt.getMonth() + 1 : 1,
        FIRST_MONTH_WITH_MONTHLY_FEES,
      );

      for (let m = startMonth; m <= currentMonth; m++) {
        const isPrincipalAdmin = player.isAdmin && player.adminType === 'principal';
        if (isPrincipalAdmin) continue;

        const monthStr = String(m).padStart(2, '0');
        const yearKey = `${player.id}-${currentYear}-${monthStr}`;
        const yearPayment = paymentsMap.get(yearKey);
        if (!yearPayment || !yearPayment.paid) {
          pendingMonthly += yearPayment?.amount || monthlyFeeAmount;
        }
      }
    });

    const pendingIncomeTransactions = (financialTransactions as Transaction[])
      .filter(t => t.type === 'income' && t.status === 'pending')
      .reduce((sum, t) => sum + getCurrentAmount(t), 0);

    const pendingExpenseTransactions = (financialTransactions as Transaction[])
      .filter(t => t.type === 'expense' && t.status === 'pending')
      .reduce((sum, t) => sum + getCurrentAmount(t), 0);

    const pending = pendingMonthly + pendingIncomeTransactions - pendingExpenseTransactions;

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
        .filter(t => t.type === 'income' && t.status !== 'pending')
        .reduce((sum, t) => sum + t.amount, 0);

      const periodExpenses = periodTransactions
        .filter(t => t.type === 'expense' && t.status !== 'pending')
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
      pending };
  }, [financialTransactions, period, monthlyPayments, suspensions, players, monthlyFeeAmount, cardValues]);

  // Preparar dados de pendências para o dialog
  const pendingDetails = useMemo(() => {
    const now = new Date();
    const currentMonthStart = startOfMonth(now);
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    // Separar entradas pendentes entre mes atual e atrasadas
    const allPendingIncomeTransactions = (financialTransactions as Transaction[])
      .filter(t => t.type === 'income' && t.status === 'pending')
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const overdueIncomeTransactions = allPendingIncomeTransactions
      .filter(t => new Date(t.date) < currentMonthStart)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const pendingIncomeTransactions = allPendingIncomeTransactions
      .filter(t => new Date(t.date) >= currentMonthStart)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const allPendingExpenseTransactions = (financialTransactions as Transaction[])
      .filter(t => t.type === 'expense' && t.status === 'pending')
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const overdueExpenseTransactions = allPendingExpenseTransactions
      .filter(t => new Date(t.date) < currentMonthStart)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const pendingExpenseTransactions = allPendingExpenseTransactions
      .filter(t => new Date(t.date) >= currentMonthStart)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // Filtrar jogadores ativos
    const suspendedPlayerIds = new Set(suspensions.map(s => s.playerId));
    const activePlayers = players.filter(p => !suspendedPlayerIds.has(p.id));
    
    // Criar mapa de pagamentos existentes
    const paymentsMap = new Map<string, typeof monthlyPayments[0]>();
    monthlyPayments.forEach(payment => {
      const key = `${payment.playerId}-${payment.year}-${payment.month}`;
      paymentsMap.set(key, payment);
    });
    
    // Gerar mensalidades pendentes (inclui atrasados) para todos os jogadores ativos
    const pendingMonthlyPayments: Array<{
      id: string;
      playerId: string;
      playerName: string;
      month: string;
      year: number;
      amount: number;
      paid: boolean;
      paidAt?: string;
      isOverdue: boolean;
    }> = [];
    
    activePlayers.forEach(player => {
      // Considera meses desde a admissao do jogador no ano atual ate o mes corrente.
      const joinedAt = new Date(player.admissionDate);
      const startMonth = Math.max(
        joinedAt.getFullYear() === currentYear ? joinedAt.getMonth() + 1 : 1,
        FIRST_MONTH_WITH_MONTHLY_FEES,
      );

      for (let m = startMonth; m <= currentMonth; m++) {
        const isPrincipalAdmin = player.isAdmin && player.adminType === 'principal';
        if (isPrincipalAdmin) continue;

        const month = String(m).padStart(2, '0');
        const key = `${player.id}-${currentYear}-${month}`;
        const existingPayment = paymentsMap.get(key);

        if (!existingPayment || !existingPayment.paid) {
          pendingMonthlyPayments.push({
            id: existingPayment?.id || '',
            playerId: player.id,
            playerName: player.fullName,
            month,
            year: currentYear,
            amount: existingPayment?.amount || monthlyFeeAmount,
            paid: false,
            paidAt: undefined,
            isOverdue: m < currentMonth });
        }
      }
    });
    
    // Keep old records from appearing as new overdue monthly fees.
    const visiblePendingMonthlyPayments = pendingMonthlyPayments.filter(
      payment => payment.year > currentYear
        || (payment.year === currentYear && parseInt(payment.month, 10) >= FIRST_MONTH_WITH_MONTHLY_FEES),
    );

    // Ordenar por mês/ano e depois por nome
    visiblePendingMonthlyPayments.sort((a, b) => {
      const dateA = new Date(a.year, parseInt(a.month) - 1);
      const dateB = new Date(b.year, parseInt(b.month) - 1);
      if (dateA.getTime() !== dateB.getTime()) {
        return dateA.getTime() - dateB.getTime();
      }
      return a.playerName.localeCompare(b.playerName);
    });

    return {
      pendingIncomeTransactions,
      overdueIncomeTransactions,
      pendingExpenseTransactions,
      overdueExpenseTransactions,
      pendingMonthlyPayments: visiblePendingMonthlyPayments };
  }, [financialTransactions, monthlyPayments, players, suspensions, monthlyFeeAmount]);

  const searchedPlayers = useMemo(() => {
    const q = paidSearchQuery.toLowerCase().trim();
    const qDigits = q.replace(/\D+/g, '');

    if (!q) return [] as typeof players;

    return players
      .filter((player) => {
        const nameMatch = displayName(player).toLowerCase().includes(q)
          || player.fullName.toLowerCase().includes(q);
        const cpfMatch = qDigits
          ? String(player.cpf || '').replace(/\D+/g, '').includes(qDigits)
          : false;
        return nameMatch || cpfMatch;
      })
      .sort((a, b) => displayName(a).localeCompare(displayName(b)));
  }, [players, paidSearchQuery]);

  const paidCountByPlayerId = useMemo(() => {
    const map = new Map<string, number>();
    monthlyPayments.forEach((mp) => {
      if (!mp.paid) return;
      map.set(mp.playerId, (map.get(mp.playerId) || 0) + 1);
    });
    return map;
  }, [monthlyPayments]);

  const selectedPaidPlayer = useMemo(
    () => players.find((player) => player.id === selectedPaidPlayerId),
    [players, selectedPaidPlayerId],
  );

  const selectedPlayerPaidPayments = useMemo(() => {
    if (!selectedPaidPlayerId) return [] as typeof monthlyPayments;

    return monthlyPayments
      .filter((mp) => mp.playerId === selectedPaidPlayerId && mp.paid)
      .sort((a, b) => {
        const dateA = new Date(a.paidAt || `${a.year}-${String(a.month).padStart(2, '0')}-01T00:00:00`).getTime();
        const dateB = new Date(b.paidAt || `${b.year}-${String(b.month).padStart(2, '0')}-01T00:00:00`).getTime();
        return dateB - dateA;
      });
  }, [monthlyPayments, selectedPaidPlayerId]);

  const recordsStartIso = useMemo(
    () => (recordsStartDate.length === 10 && validateDateBR(recordsStartDate) ? brToIsoDate(recordsStartDate) : undefined),
    [recordsStartDate],
  );

  const recordsEndIso = useMemo(
    () => (recordsEndDate.length === 10 && validateDateBR(recordsEndDate) ? brToIsoDate(recordsEndDate) : undefined),
    [recordsEndDate],
  );

  const recordsDateError = useMemo(() => {
    if (recordsStartDate && recordsStartDate.length === 10 && !validateDateBR(recordsStartDate)) {
      return 'Data inicial inválida.';
    }
    if (recordsEndDate && recordsEndDate.length === 10 && !validateDateBR(recordsEndDate)) {
      return 'Data final inválida.';
    }
    if (recordsStartIso && recordsEndIso && recordsStartIso > recordsEndIso) {
      return 'Data inicial deve ser menor ou igual à data final.';
    }
    return '';
  }, [recordsStartDate, recordsEndDate, recordsStartIso, recordsEndIso]);

  const financialHistoryRecords = useMemo(() => {
    const monthlyRecords: FinancialHistoryRecord[] = monthlyPayments
      .filter((mp) => mp.paid)
      .map((mp) => {
        const player = players.find((p) => p.id === mp.playerId);
        const paidDate = new Date(mp.paidAt || `${mp.year}-${String(mp.month).padStart(2, '0')}-01T00:00:00`);
        const dateIso = Number.isNaN(paidDate.getTime()) ? `${mp.year}-${String(mp.month).padStart(2, '0')}-01` : paidDate.toISOString();
        return {
          id: `mp-${mp.id}`,
          recordType: 'income',
          playerName: player ? displayName(player) : 'Jogador não encontrado',
          playerCpf: player?.cpf || '',
          playerCategory: player?.category || 'none',
          description: `Mensalidade ${mp.month}/${mp.year}`,
          amount: Number(mp.amount || 0),
          dateIso,
          status: 'finalizado',
        };
      });

    const monthlyTransactionIds = new Set(
      monthlyPayments
        .filter((mp) => mp.paid && mp.financialTransactionId)
        .map((mp) => mp.financialTransactionId as string),
    );

    const monthlyFallbackKeys = new Set(
      monthlyPayments
        .filter((mp) => mp.paid)
        .map((mp) => `${mp.playerId}-${mp.year}-${String(mp.month).padStart(2, '0')}`),
    );

    const transactionRecords: FinancialHistoryRecord[] = (financialTransactions as Transaction[])
      .filter((t) => {
        const isMonthlyIncome = t.type === 'income' && t.category === 'monthly_fee';
        if (!isMonthlyIncome) return true;

        if (monthlyTransactionIds.has(t.id)) return false;

        if (t.playerId) {
          const txDate = new Date(t.date);
          if (!Number.isNaN(txDate.getTime())) {
            const key = `${t.playerId}-${txDate.getFullYear()}-${String(txDate.getMonth() + 1).padStart(2, '0')}`;
            if (monthlyFallbackKeys.has(key)) return false;
          }
        }

        return true;
      })
      .map((t) => {
        const player = t.playerId ? players.find((p) => p.id === t.playerId) : undefined;
        const txDate = new Date(t.date);
        const dateIso = Number.isNaN(txDate.getTime()) ? String(t.date) : txDate.toISOString();
        return {
          id: `tx-${t.id}`,
          recordType: t.type,
          playerName: player ? displayName(player) : 'Sem jogador vinculado',
          playerCpf: player?.cpf || '',
          playerCategory: player?.category || 'none',
          description: t.description || (t.type === 'income' ? 'Entrada' : 'Saída'),
          amount: Number(t.amount || 0),
          dateIso,
          status: t.status || 'finalizado',
        };
      });

    return [...monthlyRecords, ...transactionRecords].sort((a, b) => new Date(b.dateIso).getTime() - new Date(a.dateIso).getTime());
  }, [monthlyPayments, financialTransactions, players]);

  const filteredFinancialHistoryRecords = useMemo(() => {
    if (recordsDateError) return [] as FinancialHistoryRecord[];

    const q = recordsSearchQuery.trim().toLowerCase();
    const qDigits = q.replace(/\D+/g, '');

    return financialHistoryRecords.filter((record) => {
      if (recordsTypeFilter !== 'all' && record.recordType !== recordsTypeFilter) return false;

      if (recordsCategoryFilter !== 'all') {
        if (record.playerCategory !== recordsCategoryFilter) return false;
      }

      if (recordsStartIso || recordsEndIso) {
        const dateOnly = String(record.dateIso).slice(0, 10);
        if (recordsStartIso && dateOnly < recordsStartIso) return false;
        if (recordsEndIso && dateOnly > recordsEndIso) return false;
      }

      if (!q) return true;
      const nameMatch = record.playerName.toLowerCase().includes(q) || record.description.toLowerCase().includes(q);
      const cpfMatch = qDigits ? String(record.playerCpf || '').replace(/\D+/g, '').includes(qDigits) : false;
      return nameMatch || cpfMatch;
    });
  }, [financialHistoryRecords, recordsTypeFilter, recordsCategoryFilter, recordsStartIso, recordsEndIso, recordsSearchQuery, recordsDateError]);

  useEffect(() => {
    setRecordsCurrentPage(1);
  }, [recordsSearchQuery, recordsCategoryFilter, recordsTypeFilter, recordsStartDate, recordsEndDate, recordsDateError]);

  const recordsTotalPages = Math.max(1, Math.ceil(filteredFinancialHistoryRecords.length / RECORDS_PAGE_SIZE));
  const recordsSafePage = Math.min(recordsCurrentPage, recordsTotalPages);
  const pagedFinancialHistoryRecords = filteredFinancialHistoryRecords.slice(
    (recordsSafePage - 1) * RECORDS_PAGE_SIZE,
    recordsSafePage * RECORDS_PAGE_SIZE,
  );

  const changeRecordsPage = (nextPage: number) => {
    setRecordsCurrentPage(nextPage);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL' }).format(amount);
  };

  const recordTypeLabel = (type: FinancialHistoryRecord['recordType']) => {
    if (type === 'income') return 'Entrada';
    return 'Saída';
  };

  const escapeHtml = (value: string) =>
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const handleExportFinancialHistoryPdf = async () => {
    if (filteredFinancialHistoryRecords.length === 0) {
      setInfoDialog({
        title: 'Exportar PDF',
        message: 'Não há registros para exportar com os filtros atuais.',
      });
      return;
    }

    try {
      const generatedAt = new Date().toLocaleString('pt-BR');
      const totalAmount = filteredFinancialHistoryRecords.reduce((sum, record) => {
        const signedAmount = record.recordType === 'expense' ? -Math.abs(record.amount) : Math.abs(record.amount);
        return sum + signedAmount;
      }, 0);

      const rowsHtml = filteredFinancialHistoryRecords
        .map((record, index) => {
          const date = new Date(record.dateIso);
          const dateLabel = Number.isNaN(date.getTime()) ? String(record.dateIso).slice(0, 10) : format(date, 'dd/MM/yyyy', { locale: ptBR });
          const amountLabel = record.recordType === 'expense' ? `-${formatCurrency(record.amount)}` : formatCurrency(record.amount);
          return `
            <tr>
              <td>${index + 1}</td>
              <td>${escapeHtml(recordTypeLabel(record.recordType))}</td>
              <td>${escapeHtml(record.playerName)}</td>
              <td>${escapeHtml(maskCPF(record.playerCpf || ''))}</td>
              <td>${escapeHtml(record.playerCategory === 'none' ? '-' : record.playerCategory === 'novos' ? '+Novos' : 'Veteranos')}</td>
              <td>${escapeHtml(record.description)}</td>
              <td>${escapeHtml(dateLabel)}</td>
              <td>${escapeHtml(amountLabel)}</td>
            </tr>
          `;
        })
        .join('');

      const totalAmountLabel = totalAmount < 0
        ? `-${formatCurrency(Math.abs(totalAmount))}`
        : formatCurrency(totalAmount);

      const html = `
        <html>
          <head>
            <meta charset="utf-8" />
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #111827; padding: 18px; }
              .header { display: flex; align-items: center; justify-content: space-between; border: 1px solid #e5e7eb; border-radius: 12px; padding: 14px 16px; margin-bottom: 14px; }
              .title { font-size: 18px; font-weight: 700; margin: 0; }
              .subtitle { margin: 4px 0 0; color: #6b7280; font-size: 12px; }
              .team { display: flex; align-items: center; gap: 10px; }
              .badge { width: 40px; height: 40px; object-fit: contain; }
              .meta { margin: 0 0 12px; color: #6b7280; font-size: 12px; }
              table { width: 100%; border-collapse: collapse; font-size: 10px; }
              th, td { border: 1px solid #e5e7eb; padding: 6px; text-align: left; }
              th { background: #f3f4f6; font-weight: 700; }
              tfoot td { font-weight: 700; background: #f9fafb; }
              .total-right { text-align: right; }
              tr:nth-child(even) td { background: #fafafa; }
            </style>
          </head>
          <body>
            <div class="header">
              <div>
                <p class="title">Histórico Financeiro</p>
                <p class="subtitle">Gerado em ${escapeHtml(generatedAt)}</p>
              </div>
              <div class="team">
                ${unidosLogoUri ? `<img class="badge" src="${escapeHtml(unidosLogoUri)}" />` : ''}
              </div>
            </div>
            <p class="meta">Registros: ${filteredFinancialHistoryRecords.length} | Total: ${escapeHtml(totalAmountLabel)}</p>
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Tipo</th>
                  <th>Jogador</th>
                  <th>CPF</th>
                  <th>Categoria</th>
                  <th>Descrição</th>
                  <th>Data</th>
                  <th>Valor</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
              <tfoot>
                <tr>
                  <td colspan="7" class="total-right">Total</td>
                  <td>${escapeHtml(totalAmountLabel)}</td>
                </tr>
              </tfoot>
            </table>
          </body>
        </html>
      `;

      if (Platform.OS === 'web') {
        await Print.printAsync({ html });
        return;
      }

      const result = await Print.printToFileAsync({ html, base64: false });
      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        setInfoDialog({ title: 'PDF gerado', message: `Arquivo salvo em: ${result.uri}` });
        return;
      }

      await Sharing.shareAsync(result.uri, {
        UTI: 'com.adobe.pdf',
        mimeType: 'application/pdf',
      });
    } catch (_error) {
      setErrorMessage('Não foi possível exportar o PDF.');
    }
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
    
    const now = new Date();
    const startDate = period === 'monthly' ? startOfMonth(now) : startOfYear(now);
    const endDate = period === 'monthly' ? endOfMonth(now) : endOfYear(now);
    const points = period === 'monthly'
      ? eachDayOfInterval({ start: startDate, end: endDate })
      : eachMonthOfInterval({ start: startDate, end: endDate });

    return (
      <View style={{ height: chartHeight + 30, marginTop: 20, marginBottom: 20 }}>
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
        {/* Labels do eixo X */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4, marginTop: 8 }}>
          {points.map((point, index) => {
            // Mostrar apenas alguns labels para não poluir
            const showLabel = period === 'monthly' 
              ? index % 5 === 0 || index === points.length - 1
              : true;
            
            if (!showLabel) return <View key={index} style={{ flex: 1 }} />;
            
            const label = period === 'monthly'
              ? format(point, 'd', { locale: ptBR })
              : format(point, 'MMM', { locale: ptBR });
            
            return (
              <Text key={index} style={{ flex: 1, fontSize: 10, color: Colors.textSecondary, textAlign: 'center' }}>
                {label}
              </Text>
            );
          })}
        </View>
      </View>
    );
  };

  const renderOverview = () => (
    <ScrollView 
      style={{ flex: 1 }} 
      contentContainerStyle={{ paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
    >
      {isLoading ? (
        <View style={{ paddingHorizontal: 16, paddingTop: 20, gap: 16 }}>
          <Skeleton width={200} height={16} />
          <Skeleton width={180} height={40} />
          <Skeleton width="100%" height={200} />
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
            <SkeletonFinancialCard style={{ flex: 1 }} />
            <SkeletonFinancialCard style={{ flex: 1 }} />
          </View>
          <SkeletonFinancialCard />
        </View>
      ) : (
        <>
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
              gap: 6 }}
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
          color: financialData.balance >= 0 ? Colors.success : Colors.error }}>
          {formatCurrency(financialData.balance)}
        </Text>

        {renderChart()}
      </View>

      {/* Cards de Entrada e Saída */}
      <View style={{ 
        flexDirection: 'row', 
        paddingHorizontal: 16, 
        gap: 12,
        marginBottom: 24 }}>
        <TouchableOpacity
          onPress={() => router.push({ pathname: '/financial-transactions', params: { type: 'income' } })}
          style={{ flex: 1 }}
        >
          <View style={{
            backgroundColor: Colors.surface,
            borderRadius: 16,
            padding: 16 }}>
            <View style={{
              backgroundColor: 'rgba(76, 175, 80, 0.2)',
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 8,
              alignSelf: 'flex-start',
              marginBottom: 8 }}>
              <Text style={{ fontSize: 12, color: Colors.success, fontWeight: '600' }}>
                Entradas
              </Text>
            </View>
            <Text style={{
              fontSize: 20,
              fontWeight: 'bold',
              color: Colors.text }}>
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
            padding: 16 }}>
            <View style={{
              backgroundColor: 'rgba(244, 67, 54, 0.2)',
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 8,
              alignSelf: 'flex-start',
              marginBottom: 8 }}>
              <Text style={{ fontSize: 12, color: Colors.error, fontWeight: '600' }}>
                Saídas
              </Text>
            </View>
            <Text style={{
              fontSize: 20,
              fontWeight: 'bold',
              color: Colors.text }}>
              {formatCurrency(financialData.expenses)}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Valor Pendente */}
      <View style={{ paddingHorizontal: 16, marginBottom: 24 }}>
        <TouchableOpacity onPress={() => setShowPendingDialog(true)}>
          <View style={{ backgroundColor: Colors.surface, borderRadius: 16, padding: 16 }}>
            <View style={{
              backgroundColor: 'rgba(255, 193, 7, 0.12)',
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 8,
              alignSelf: 'flex-start',
              marginBottom: 8 }}>
              <Text style={{ fontSize: 12, color: Colors.warning, fontWeight: '600' }}>
                Pendente
              </Text>
            </View>
            <Text style={{
              fontSize: 20,
              fontWeight: 'bold',
              color: Colors.text }}>
              {formatCurrency(financialData.pending)}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      <View style={{ paddingHorizontal: 16, marginBottom: 24 }}>
        <View style={{ backgroundColor: Colors.surface, borderRadius: 16, padding: 16 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 10 }}>
            Mensalidades pagas
          </Text>

          <Input
            value={paidSearchQuery}
            onChangeText={setPaidSearchQuery}
            placeholder="Filtrar por nome ou CPF"
            leftIcon="search-outline"
            rightIcon={paidSearchQuery ? 'close-circle' : undefined}
            onRightIconPress={() => setPaidSearchQuery('')}
          />

          {paidSearchQuery.trim() && searchedPlayers.length === 0 ? (
            <Text style={{ color: Colors.textSecondary, fontSize: 12 }}>Nenhum jogador encontrado com este filtro.</Text>
          ) : paidSearchQuery.trim() ? (
            <View style={{ gap: 8 }}>
              {searchedPlayers.map((player) => (
                <TouchableOpacity
                  key={player.id}
                  onPress={() => setSelectedPaidPlayerId(player.id)}
                  style={{
                    backgroundColor: Colors.background,
                    borderWidth: 1,
                    borderColor: Colors.border,
                    borderRadius: 10,
                    padding: 10,
                  }}
                >
                  <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text }}>{displayName(player)}</Text>
                  <Text style={{ fontSize: 12, color: Colors.textSecondary }}>CPF: {maskCPF(player.cpf || '')}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
        </View>
      </View>

      <View style={{ paddingHorizontal: 16, marginBottom: 24 }}>
        <View style={{ backgroundColor: Colors.surface, borderRadius: 16, padding: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.text }}>Registros financeiros</Text>
            <TouchableOpacity
              onPress={handleExportFinancialHistoryPdf}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: Colors.background,
                borderWidth: 1,
                borderColor: Colors.border,
                borderRadius: 8,
                paddingHorizontal: 10,
                paddingVertical: 7,
              }}
            >
              <Ionicons name="download-outline" size={14} color={Colors.primary} />
              <Text style={{ color: Colors.primary, fontSize: 12, fontWeight: '700' }}>Exportar PDF</Text>
            </TouchableOpacity>
          </View>

          <Input
            value={recordsSearchQuery}
            onChangeText={setRecordsSearchQuery}
            placeholder="Filtrar por jogador (nome/CPF)"
            leftIcon="search-outline"
            rightIcon={recordsSearchQuery ? 'close-circle' : undefined}
            onRightIconPress={() => setRecordsSearchQuery('')}
          />

          <Text style={{ fontSize: 13, color: Colors.textSecondary, marginBottom: 8 }}>Categoria</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            {RECORD_CATEGORY_OPTIONS.map((opt) => {
              const active = recordsCategoryFilter === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  onPress={() => setRecordsCategoryFilter(opt.key)}
                  style={{
                    paddingVertical: 8,
                    paddingHorizontal: 12,
                    borderRadius: 8,
                    backgroundColor: active ? Colors.primary : Colors.background,
                    borderWidth: active ? 0 : 1,
                    borderColor: Colors.border,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '600', color: active ? Colors.background : Colors.text }}>{opt.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={{ fontSize: 13, color: Colors.textSecondary, marginBottom: 8 }}>Tipo</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {RECORD_TYPE_OPTIONS.map((opt) => {
              const active = recordsTypeFilter === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  onPress={() => setRecordsTypeFilter(opt.key)}
                  style={{
                    paddingVertical: 8,
                    paddingHorizontal: 12,
                    borderRadius: 8,
                    backgroundColor: active ? Colors.primary : Colors.background,
                    borderWidth: active ? 0 : 1,
                    borderColor: Colors.border,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '600', color: active ? Colors.background : Colors.text }}>{opt.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Input
            label="Data inicial"
            placeholder="dd/mm/aaaa"
            keyboardType="numeric"
            value={recordsStartDate}
            onChangeText={(t) => setRecordsStartDate(maskDateBR(t))}
            maxLength={10}
          />
          <Input
            label="Data final"
            placeholder="dd/mm/aaaa"
            keyboardType="numeric"
            value={recordsEndDate}
            onChangeText={(t) => setRecordsEndDate(maskDateBR(t))}
            maxLength={10}
          />
          {recordsDateError ? <Text style={{ color: Colors.error, fontSize: 12, marginBottom: 8 }}>{recordsDateError}</Text> : null}

          <Text style={{ color: Colors.textSecondary, fontSize: 12, marginBottom: 8 }}>
            {filteredFinancialHistoryRecords.length} {filteredFinancialHistoryRecords.length === 1 ? 'registro encontrado' : 'registros encontrados'}
          </Text>

          {filteredFinancialHistoryRecords.length === 0 ? (
            <Text style={{ color: Colors.textSecondary, fontSize: 12 }}>Nenhum registro encontrado com os filtros atuais.</Text>
          ) : (
            <View style={{ gap: 8 }}>
              {pagedFinancialHistoryRecords.map((record) => {
                const date = new Date(record.dateIso);
                const dateLabel = Number.isNaN(date.getTime()) ? String(record.dateIso).slice(0, 10) : format(date, 'dd/MM/yyyy', { locale: ptBR });
                const amountLabel = record.recordType === 'expense' ? `-${formatCurrency(record.amount)}` : formatCurrency(record.amount);
                const hasLinkedPlayer = !!record.playerName
                  && record.playerName !== 'Sem jogador vinculado'
                  && record.playerName !== 'Jogador não encontrado';
                const hasCpf = !!String(record.playerCpf || '').replace(/\D+/g, '');
                const hasCategory = record.playerCategory !== 'none';

                return (
                  <View
                    key={record.id}
                    style={{
                      backgroundColor: Colors.background,
                      borderWidth: 1,
                      borderColor: Colors.border,
                      borderRadius: 10,
                      padding: 10,
                    }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text }}>{recordTypeLabel(record.recordType)}</Text>
                    {hasLinkedPlayer ? <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Jogador: {record.playerName}</Text> : null}
                    {hasCpf ? <Text style={{ fontSize: 12, color: Colors.textSecondary }}>CPF: {maskCPF(record.playerCpf || '')}</Text> : null}
                    {hasCategory ? <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Categoria: {record.playerCategory === 'novos' ? '+Novos' : 'Veteranos'}</Text> : null}
                    <Text style={{ fontSize: 12, color: Colors.text }}>Descrição: {record.description}</Text>
                    <Text style={{ fontSize: 12, color: Colors.text }}>Valor: {amountLabel}</Text>
                    <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Data: {dateLabel}</Text>
                  </View>
                );
              })}

              {filteredFinancialHistoryRecords.length > 0 ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, marginTop: 8 }}>
                  <Text style={{ color: Colors.textSecondary, fontSize: 12 }}>
                    Exibindo {pagedFinancialHistoryRecords.length} de {filteredFinancialHistoryRecords.length} {filteredFinancialHistoryRecords.length === 1 ? 'registro' : 'registros'}
                  </Text>
                  <TouchableOpacity
                    onPress={() => changeRecordsPage(Math.max(1, recordsSafePage - 1))}
                    disabled={recordsSafePage === 1}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      backgroundColor: recordsSafePage === 1 ? Colors.surface : Colors.primary,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="chevron-back" size={18} color={recordsSafePage === 1 ? Colors.textSecondary : Colors.background} />
                  </TouchableOpacity>
                  <Text style={{ color: Colors.text, fontSize: 13, fontWeight: '600' }}>
                    {recordsSafePage} / {recordsTotalPages}
                  </Text>
                  <TouchableOpacity
                    onPress={() => changeRecordsPage(Math.min(recordsTotalPages, recordsSafePage + 1))}
                    disabled={recordsSafePage === recordsTotalPages}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      backgroundColor: recordsSafePage === recordsTotalPages ? Colors.surface : Colors.primary,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="chevron-forward" size={18} color={recordsSafePage === recordsTotalPages ? Colors.textSecondary : Colors.background} />
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>
          )}
        </View>
      </View>
        </>
      )}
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
          backgroundColor: Colors.background }}>
          <Text style={{
            fontSize: 28,
            fontWeight: 'bold',
            color: Colors.text }}>
            Financeiro
          </Text>
        </View>

        {/* Content */}
        {renderOverview()}

        {/* Dialog de Pendências */}
        <Dialog
          visible={showPendingDialog}
          title="Valores pendentes"
          variant="info"
          singleButton
          confirmText="Fechar"
          onConfirm={() => setShowPendingDialog(false)}
          content={
            <ScrollView style={{ maxHeight: 400 }} showsVerticalScrollIndicator={false}>
              <View style={{ gap: 16 }}>
                {/* Seção de Entradas Pendentes */}
                {pendingDetails.pendingIncomeTransactions.length > 0 && (
                  <View>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.success, marginBottom: 8 }}>
                          Entradas pendentes (mês atual)
                        </Text>
                    <View style={{ gap: 8 }}>
                      {pendingDetails.pendingIncomeTransactions.map(t => {
                        const isCard = typeof t.description === 'string' && t.description.toLowerCase().includes('cartão');
                        const player = t.playerId ? players.find(p => p.id === t.playerId) : undefined;
                        // Para cartões, usar primeiro nome; para outras transações, usar apelido se disponível
                        const playerName = player 
                          ? (isCard ? player.fullName.split(' ')[0] : displayName(player))
                          : 'Jogador';
                        const title = isCard ? `Cartão - ${playerName}` : t.description;
                        const subtitle = isCard ? t.description.split(' - ')[0] : undefined;
                        
                        return (
                          <View
                            key={t.id}
                            style={{
                              backgroundColor: Colors.background,
                              padding: 12,
                              borderRadius: 8,
                              borderWidth: 1,
                              borderColor: Colors.border }}
                          >
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                              <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text }}>
                                  {title}
                                </Text>
                                {subtitle && (
                                  <Text style={{ fontSize: 12, color: Colors.text, marginTop: 2 }}>
                                    {subtitle}
                                  </Text>
                                )}
                                <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 2 }}>
                                  {format(new Date(t.date), 'dd/MM/yyyy', { locale: ptBR })}
                                </Text>
                              </View>
                              <View style={{ alignItems: 'flex-end', gap: 8 }}>
                                <Text style={{ fontSize: 16, fontWeight: 'bold', color: Colors.warning }}>
                                  {formatCurrency(getCurrentAmount(t))}
                                </Text>
                                <TouchableOpacity
                                  onPress={() => requestConfirmTransaction(t)}
                                  disabled={processingKey !== null}
                                  style={{
                                    backgroundColor: processingKey === `tx-${t.id}` ? `${Colors.primary}99` : Colors.primary,
                                    paddingHorizontal: 10,
                                    paddingVertical: 6,
                                    borderRadius: 8 }}
                                >
                                  <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.background }}>
                                    Confirmar
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                )}

                {/* Seção de Saídas Pendentes */}
                {pendingDetails.pendingExpenseTransactions.length > 0 && (
                  <View>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.error, marginBottom: 8 }}>
                          Saídas pendentes (mês atual)
                        </Text>
                    <View style={{ gap: 8 }}>
                      {pendingDetails.pendingExpenseTransactions.map(t => {
                        const isCard = typeof t.description === 'string' && t.description.toLowerCase().includes('cartão');
                        const player = t.playerId ? players.find(p => p.id === t.playerId) : undefined;
                        // Para cartões, usar primeiro nome; para outras transações, usar apelido se disponível
                        const playerName = player 
                          ? (isCard ? player.fullName.split(' ')[0] : displayName(player))
                          : 'Jogador';
                        const title = isCard ? `Cartão - ${playerName}` : t.description;
                        const subtitle = isCard ? t.description.split(' - ')[0] : undefined;
                        
                        return (
                          <View
                            key={t.id}
                            style={{
                              backgroundColor: Colors.background,
                              padding: 12,
                              borderRadius: 8,
                              borderWidth: 1,
                              borderColor: Colors.border }}
                          >
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                              <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text }}>
                                  {title}
                                </Text>
                                {subtitle && (
                                  <Text style={{ fontSize: 12, color: Colors.text, marginTop: 2 }}>
                                    {subtitle}
                                  </Text>
                                )}
                                <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 2 }}>
                                  {format(new Date(t.date), 'dd/MM/yyyy', { locale: ptBR })}
                                </Text>
                              </View>
                              <View style={{ alignItems: 'flex-end', gap: 8 }}>
                                <Text style={{ fontSize: 16, fontWeight: 'bold', color: Colors.warning }}>
                                  -{formatCurrency(getCurrentAmount(t))}
                                </Text>
                                <TouchableOpacity
                                  onPress={() => requestConfirmTransaction(t)}
                                  disabled={processingKey !== null}
                                  style={{
                                    backgroundColor: processingKey === `tx-${t.id}` ? `${Colors.primary}99` : Colors.primary,
                                    paddingHorizontal: 10,
                                    paddingVertical: 6,
                                    borderRadius: 8 }}
                                >
                                  <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.background }}>
                                    Confirmar
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                )}

                {/* Seção de Saídas Atrasadas */}
                {pendingDetails.overdueExpenseTransactions.length > 0 && (
                  <View>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.error, marginBottom: 8 }}>
                          Saídas atrasadas
                        </Text>
                    <View style={{ gap: 8 }}>
                      {pendingDetails.overdueExpenseTransactions.map(t => {
                        const isCard = typeof t.description === 'string' && t.description.toLowerCase().includes('cartão');
                        const player = t.playerId ? players.find(p => p.id === t.playerId) : undefined;
                        const playerName = player
                          ? (isCard ? player.fullName.split(' ')[0] : displayName(player))
                          : 'Jogador';
                        const title = isCard ? `Cartão - ${playerName}` : t.description;
                        const subtitle = isCard ? t.description.split(' - ')[0] : undefined;

                        return (
                          <View
                            key={t.id}
                            style={{
                              backgroundColor: Colors.background,
                              padding: 12,
                              borderRadius: 8,
                              borderWidth: 1,
                              borderColor: Colors.border }}
                          >
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                              <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text }}>
                                  {title}
                                </Text>
                                {subtitle && (
                                  <Text style={{ fontSize: 12, color: Colors.text, marginTop: 2 }}>
                                    {subtitle}
                                  </Text>
                                )}
                                <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 2 }}>
                                  {format(new Date(t.date), 'dd/MM/yyyy', { locale: ptBR })}
                                </Text>
                              </View>
                              <View style={{ alignItems: 'flex-end', gap: 8 }}>
                                <Text style={{ fontSize: 16, fontWeight: 'bold', color: Colors.warning }}>
                                  -{formatCurrency(getCurrentAmount(t))}
                                </Text>
                                <TouchableOpacity
                                  onPress={() => requestConfirmTransaction(t)}
                                  disabled={processingKey !== null}
                                  style={{
                                    backgroundColor: processingKey === `tx-${t.id}` ? `${Colors.primary}99` : Colors.primary,
                                    paddingHorizontal: 10,
                                    paddingVertical: 6,
                                    borderRadius: 8 }}
                                >
                                  <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.background }}>
                                    Confirmar
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                )}

                {/* Seção de Mensalidades Pendentes */}
                {pendingDetails.pendingMonthlyPayments.length > 0 && (
                  <View>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text, marginBottom: 8 }}>
                      Mensalidades pendentes
                    </Text>
                    {(() => {
                      const monthNames: Record<string, string> = {
                        '01': 'Jan', '02': 'Fev', '03': 'Mar', '04': 'Abr',
                        '05': 'Mai', '06': 'Jun', '07': 'Jul', '08': 'Ago',
                        '09': 'Set', '10': 'Out', '11': 'Nov', '12': 'Dez'
                      };

                      const overdueMonthlyPayments = pendingDetails.pendingMonthlyPayments.filter(mp => mp.isOverdue);
                      const currentMonthPendingPayments = pendingDetails.pendingMonthlyPayments.filter(mp => !mp.isOverdue);

                      const renderMonthlyPaymentItem = (mp: PendingMonthlyListItem) => (
                        <View
                          key={mp.id || `${mp.playerId}-${mp.month}-${mp.year}`}
                          style={{
                            backgroundColor: Colors.background,
                            padding: 12,
                            borderRadius: 8,
                            borderWidth: 1,
                            borderColor: Colors.border }}
                        >
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                            <View style={{ flex: 1 }}>
                              <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text }}>
                                {mp.playerName}
                              </Text>
                              <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 2 }}>
                                {monthNames[mp.month]}/{mp.year}
                              </Text>
                            </View>
                            <View style={{ alignItems: 'flex-end', gap: 8 }}>
                              <Text style={{ fontSize: 16, fontWeight: 'bold', color: Colors.warning }}>
                                {formatCurrency(mp.amount)}
                              </Text>
                              <TouchableOpacity
                                onPress={() => requestConfirmMonthlyPayment(mp)}
                                disabled={processingKey !== null}
                                style={{
                                  backgroundColor: processingKey === `mp-${mp.id || `${mp.playerId}-${mp.year}-${mp.month}`}` ? `${Colors.primary}99` : Colors.primary,
                                  paddingHorizontal: 10,
                                  paddingVertical: 6,
                                  borderRadius: 8 }}
                              >
                                <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.background }}>
                                  Confirmar
                                </Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      );

                      return (
                        <View style={{ gap: 12 }}>
                          {currentMonthPendingPayments.length > 0 && (
                            <View>
                              <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.warning, marginBottom: 8 }}>
                                Mês atual
                              </Text>
                              <View style={{ gap: 8 }}>
                                {currentMonthPendingPayments.map(renderMonthlyPaymentItem)}
                              </View>
                            </View>
                          )}

                          {overdueMonthlyPayments.length > 0 && (
                            <View>
                              <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.error, marginBottom: 8 }}>
                                Mensalidades atrasadas
                              </Text>
                              <View style={{ gap: 8 }}>
                                {overdueMonthlyPayments.map(renderMonthlyPaymentItem)}
                              </View>
                            </View>
                          )}
                        </View>
                      );
                    })()}
                  </View>
                )}

                {/* Seção de Entradas Atrasadas */}
                {pendingDetails.overdueIncomeTransactions.length > 0 && (
                  <View>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.error, marginBottom: 8 }}>
                          Entradas atrasadas
                        </Text>
                    <View style={{ gap: 8 }}>
                      {pendingDetails.overdueIncomeTransactions.map(t => {
                        const isCard = typeof t.description === 'string' && t.description.toLowerCase().includes('cartão');
                        const player = t.playerId ? players.find(p => p.id === t.playerId) : undefined;
                        const playerName = player
                          ? (isCard ? player.fullName.split(' ')[0] : displayName(player))
                          : 'Jogador';
                        const title = isCard ? `Cartão - ${playerName}` : t.description;
                        const subtitle = isCard ? t.description.split(' - ')[0] : undefined;

                        return (
                          <View
                            key={t.id}
                            style={{
                              backgroundColor: Colors.background,
                              padding: 12,
                              borderRadius: 8,
                              borderWidth: 1,
                              borderColor: Colors.border }}
                          >
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                              <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text }}>
                                  {title}
                                </Text>
                                {subtitle && (
                                  <Text style={{ fontSize: 12, color: Colors.text, marginTop: 2 }}>
                                    {subtitle}
                                  </Text>
                                )}
                                <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 2 }}>
                                  {format(new Date(t.date), 'dd/MM/yyyy', { locale: ptBR })}
                                </Text>
                              </View>
                              <View style={{ alignItems: 'flex-end', gap: 8 }}>
                                <Text style={{ fontSize: 16, fontWeight: 'bold', color: Colors.warning }}>
                                  {formatCurrency(getCurrentAmount(t))}
                                </Text>
                                <TouchableOpacity
                                  onPress={() => requestConfirmTransaction(t)}
                                  disabled={processingKey !== null}
                                  style={{
                                    backgroundColor: processingKey === `tx-${t.id}` ? `${Colors.primary}99` : Colors.primary,
                                    paddingHorizontal: 10,
                                    paddingVertical: 6,
                                    borderRadius: 8 }}
                                >
                                  <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.background }}>
                                    Confirmar
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                )}

                {pendingDetails.pendingIncomeTransactions.length === 0 && 
                 pendingDetails.overdueIncomeTransactions.length === 0 &&
                 pendingDetails.pendingExpenseTransactions.length === 0 &&
                 pendingDetails.overdueExpenseTransactions.length === 0 &&
                 pendingDetails.pendingMonthlyPayments.length === 0 && (
                  <Text style={{ fontSize: 14, color: Colors.textSecondary, textAlign: 'center', paddingVertical: 20 }}>
                    Nenhum valor pendente
                  </Text>
                )}
              </View>
            </ScrollView>
          }
        />

        <Dialog
          visible={!!selectedPaidPlayerId}
          title={selectedPaidPlayer ? `Pagamentos - ${displayName(selectedPaidPlayer)}` : 'Pagamentos'}
          variant="info"
          singleButton
          confirmText="Fechar"
          onConfirm={() => setSelectedPaidPlayerId(null)}
          content={
            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {selectedPaidPlayer ? (
                <View style={{ gap: 8 }}>
                  <Text style={{ fontSize: 12, color: Colors.textSecondary }}>CPF: {maskCPF(selectedPaidPlayer.cpf || '')}</Text>
                  {selectedPlayerPaidPayments.length === 0 ? (
                    <Text style={{ fontSize: 12, color: Colors.textSecondary }}>Este jogador ainda não possui pagamentos registrados.</Text>
                  ) : (
                    selectedPlayerPaidPayments.map((payment) => {
                      const paidDate = new Date(payment.paidAt || `${payment.year}-${String(payment.month).padStart(2, '0')}-01T00:00:00`);
                      return (
                        <View
                          key={payment.id}
                          style={{
                            backgroundColor: Colors.background,
                            borderWidth: 1,
                            borderColor: Colors.border,
                            borderRadius: 10,
                            padding: 10,
                          }}
                        >
                          <Text style={{ fontSize: 12, color: Colors.text }}>Referência: {payment.month}/{payment.year}</Text>
                          <Text style={{ fontSize: 12, color: Colors.text }}>Valor pago: {formatCurrency(Number(payment.amount || 0))}</Text>
                          <Text style={{ fontSize: 12, color: Colors.textSecondary }}>
                            Pago em: {format(paidDate, 'dd/MM/yyyy', { locale: ptBR })}
                          </Text>
                        </View>
                      );
                    })
                  )}
                </View>
              ) : null}
            </ScrollView>
          }
        />

        <Dialog
          visible={confirmDialog.visible}
          title={confirmDialog.title}
          message={confirmDialog.message}
          variant="info"
          confirmText="Confirmar"
          cancelText="Cancelar"
          onConfirm={handleConfirmDialog}
          onCancel={closeConfirmDialog}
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
          visible={!!infoDialog}
          title={infoDialog?.title ?? ''}
          message={infoDialog?.message ?? ''}
          variant="info"
          singleButton
          onConfirm={() => setInfoDialog(null)}
          onCancel={() => setInfoDialog(null)}
        />
      </View>
    </>
  );
}
