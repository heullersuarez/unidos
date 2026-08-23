import React, { useState, useMemo, useEffect, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, FlatList } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { format, isBefore } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import Colors from '@/constants/Colors';
import { displayName } from '@/helpers/player';
import { router, useLocalSearchParams } from 'expo-router';
import MonthlyPaymentDialog from '@/components/MonthlyPaymentDialog';
import Dialog from '@/components/ui/Dialog';
import { SkeletonListItem, Skeleton } from '@/components/Skeleton';

type TransactionType = 'income' | 'expense';
type TabType = 'all' | 'monthly';
type Category = 'novos' | 'veteranos';

interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: 'income' | 'expense';
  date: string;
  category?: string;
  playerId?: string;
  status?: 'pending' | 'finished';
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
  const { players, financialTransactions = [], monthlyPayments = [], suspensions = [], updateMonthlyPayment, addMonthlyPayment, updateFinancialTransaction, deleteFinancialTransaction, refreshData, settings } = useApp();
  const initialTabParam = (params.tab as string) === 'monthly' ? 'monthly' : 'all';
  const [selectedTab, setSelectedTab] = useState<TabType>(initialTabParam as TabType);
  const [selectedCategory, setSelectedCategory] = useState<Category>('novos');
  const [expandedMonth, setExpandedMonth] = useState<string | null>(null);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<any | null>(null);
  const [selectedPendingTransaction, setSelectedPendingTransaction] = useState<Transaction | null>(null);
  const [expandedMonths, setExpandedMonths] = useState<Set<string>>(new Set());
  const [pendingTxDialogVisible, setPendingTxDialogVisible] = useState(false);
  const [deleteTransactionDialog, setDeleteTransactionDialog] = useState<{ visible: boolean; transaction: Transaction | null }>({ visible: false, transaction: null });
  const [isLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const deletingRef = useRef(false);
  const ALL_TRANSACTIONS_PAGE_SIZE = 10;
  const [allTransactionsPage, setAllTransactionsPage] = useState(1);

  const showSuccess = (message: string, onDone?: () => void) => {
    // Evita conflito de Modal no Android (fechar um e abrir outro no mesmo tick)
    setTimeout(() => {
      setSuccessMessage(message);
      onDone?.();
    }, 300);
  };

  const showError = (message: string) => {
    setTimeout(() => setErrorMessage(message), 300);
  };

  useEffect(() => { if (params.success) showSuccess(params.success as string); }, [params.success]);

  const monthlyFeeAmount = settings.monthlyFeeAmount;

  const isIncome = transactionType === 'income';

  // Exibir apenas entradas e saídas de outubro e novembro
  const transactions = useMemo(() => {
    return (financialTransactions as Transaction[])
      .filter(t => t.type === transactionType)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [financialTransactions, transactionType]);

  const allTransactionsTotalPages = Math.max(1, Math.ceil(transactions.length / ALL_TRANSACTIONS_PAGE_SIZE));
  const allTransactionsSafePage = Math.min(allTransactionsPage, allTransactionsTotalPages);
  const paginatedTransactions = transactions.slice(
    (allTransactionsSafePage - 1) * ALL_TRANSACTIONS_PAGE_SIZE,
    allTransactionsSafePage * ALL_TRANSACTIONS_PAGE_SIZE,
  );

  useEffect(() => {
    setAllTransactionsPage(1);
  }, [transactionType, financialTransactions]);



  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL' }).format(amount);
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
        borderBottomColor: Colors.border }}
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
        marginRight: 12 }}>
        <Text style={{
          fontSize: 18,
          fontWeight: 'bold',
          color: 
            payment.status === 'paid' ? Colors.success :
            payment.status === 'overdue' ? Colors.error :
            '#FF9800' }}>
          {payment.playerName.charAt(0).toUpperCase()}
        </Text>
      </View>

      <View style={{ flex: 1 }}>
        <Text style={{
          fontSize: 14,
          fontWeight: '600',
          color: Colors.text }}>
          {payment.playerName}
        </Text>
        <Text style={{
          fontSize: 12,
          color: Colors.textSecondary }}>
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
        borderRadius: 12 }}>
        <Text style={{
          fontSize: 11,
          fontWeight: '700',
          color: Colors.background }}>
          {payment.status === 'paid' ? 'PAGO' :
           payment.status === 'overdue' ? 'ATRASADO' :
           'PENDENTE'}
        </Text>
      </View>
    </View>
  );

  const handleDeleteTransaction = (transaction: Transaction) => {
    setDeleteTransactionDialog({ visible: true, transaction });
  };

  const handleConfirmDeleteTransaction = async () => {
    const transaction = deleteTransactionDialog.transaction;
    if (!transaction || deletingRef.current) return;
    deletingRef.current = true;
    const isMonthlyFee = isIncome && transaction.category === 'monthly_fee';
    const relatedPayment = isMonthlyFee
      ? monthlyPayments.find((p: any) => p.financialTransactionId === transaction.id)
      : undefined;
    setDeleteTransactionDialog({ visible: false, transaction: null });
    try {
      if (isMonthlyFee && relatedPayment) {
        await updateMonthlyPayment((relatedPayment as any).id, { paid: false });
      } else {
        await deleteFinancialTransaction(transaction.id);
      }
      await refreshData();
      showSuccess(isMonthlyFee ? 'Mensalidade revertida para pendente!' : `${isIncome ? 'Entrada' : 'Saída'} excluída!`);
    } catch (e: any) {
      console.error('Erro ao excluir transação', e);
      showError(e?.message || `Não foi possível excluir a ${isIncome ? 'entrada' : 'saída'}. Tente novamente.`);
    } finally {
      deletingRef.current = false;
    }
  };

  const renderAllTransactions = () => (
    <View style={{
      backgroundColor: Colors.surface,
      borderRadius: 16,
      padding: 16,
      marginBottom: 16 }}>
      {paginatedTransactions.map((transaction) => {
        const isMonthlyFee = isIncome && transaction.category === 'monthly_fee';
        const relatedPayment = isMonthlyFee
          ? monthlyPayments.find(p => p.financialTransactionId === transaction.id)
          : undefined;
        const playerName = transaction.playerId
          ? players.find(pl => pl.id === transaction.playerId)?.fullName
          : undefined;

        // Card transactions: description contains 'cartão'
        const isCard = isIncome && typeof transaction.description === 'string' && transaction.description.toLowerCase().includes('cartão');
        // Para cartões, usar apenas o primeiro nome
        const displayPlayerName = isCard && playerName ? playerName.split(' ')[0] : playerName;
        const title = isCard
          ? `Cartão - ${displayPlayerName ?? 'Jogador'}`
          : isMonthlyFee
            ? `Mensalidade - ${playerName ?? 'Jogador'}`
            : transaction.description;

        const subtitle = isMonthlyFee && relatedPayment
          ? format(new Date(relatedPayment.paidAt ?? transaction.date), 'dd/MM/yyyy HH:mm')
          : format(new Date(transaction.date), 'dd/MM/yyyy HH:mm');

        // Determine colors based on transaction status
        const isPending = transaction.status === 'pending';
        const amountColor = isPending ? Colors.warning : (isIncome ? Colors.success : Colors.error);
        const iconColor = isPending ? Colors.warning : (isIncome ? Colors.success : Colors.error);
        const iconBg = isPending ? (Colors.warning + '20') : (isIncome ? 'rgba(76, 175, 80, 0.2)' : 'rgba(244, 67, 54, 0.2)');
        const onPressPending = () => {
          if (!isPending) return;
          setSelectedPendingTransaction(transaction);
          setPendingTxDialogVisible(true);
        };

        return (
          <TouchableOpacity
            key={transaction.id}
            onPress={isPending ? onPressPending : undefined}
            activeOpacity={isPending ? 0.7 : 1}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: Colors.border }}
          >
              <View style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: iconBg,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12 }}>
              <Ionicons
                name={isIncome ? 'arrow-down' : 'arrow-up'}
                size={20}
                color={iconColor}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '500', color: Colors.text }}>
                {title}
              </Text>

              {/* For card transactions show the specific card description under the title */}
              {isCard ? (
                <Text style={{ fontSize: 12, color: Colors.text, marginTop: 2 }}>
                  {transaction.description.split(' - ')[0]}
                </Text>
              ) : (
                isIncome && transaction.category && transaction.category !== 'monthly_fee' && (
                  <Text style={{ fontSize: 12, color: Colors.text, marginTop: 2 }}>
                    {transaction.category === 'sponsorship' ? 'Patrocínio'
                      : transaction.category === 'raffle' ? 'Rifa'
                      : transaction.category === 'simple' ? 'Simples'
                      : transaction.category === 'other' ? 'Outro'
                      : transaction.category === 'materials' ? 'Materiais'
                      : transaction.category === 'referee' ? 'Árbitro'
                      : transaction.category}
                  </Text>
                )
              )}

              <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 2 }}>{subtitle}</Text>
            </View>

            <Text style={{
              fontSize: 16,
              fontWeight: 'bold',
              color: amountColor }}>
              {formatCurrency(transaction.amount)}
            </Text>

            {!isPending && (
              <TouchableOpacity
                onPress={() => handleDeleteTransaction(transaction)}
                style={{ marginLeft: 12, padding: 4 }}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="trash-outline" size={18} color={Colors.error} />
              </TouchableOpacity>
            )}
          </TouchableOpacity>
        );
      })}

      {transactions.length === 0 && (
        <Text style={{
          fontSize: 14,
          color: Colors.textSecondary,
          textAlign: 'center',
          paddingVertical: 20 }}>
          Nenhuma {isIncome ? 'entrada' : 'saída'} registrada
        </Text>
      )}

      {transactions.length > ALL_TRANSACTIONS_PAGE_SIZE && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 }}>
          <TouchableOpacity
            onPress={() => setAllTransactionsPage(p => Math.max(1, p - 1))}
            disabled={allTransactionsSafePage <= 1}
            style={{ padding: 8, opacity: allTransactionsSafePage <= 1 ? 0.4 : 1 }}
          >
            <Ionicons name="chevron-back" size={20} color={Colors.text} />
          </TouchableOpacity>

          <Text style={{ fontSize: 13, color: Colors.textSecondary }}>
            Página {allTransactionsSafePage} de {allTransactionsTotalPages}
          </Text>

          <TouchableOpacity
            onPress={() => setAllTransactionsPage(p => Math.min(allTransactionsTotalPages, p + 1))}
            disabled={allTransactionsSafePage >= allTransactionsTotalPages}
            style={{ padding: 8, opacity: allTransactionsSafePage >= allTransactionsTotalPages ? 0.4 : 1 }}
          >
            <Ionicons name="chevron-forward" size={20} color={Colors.text} />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  // ---- MENSALIDADES INTEGRADAS ----
  interface PaymentWithPlayer {
    id: string;
    playerId: string;
    playerName: string;
    month: string;
    year: number;
    amount: number;
    paid: boolean;
    paidAt?: string;
  }

  interface MonthStats {
    month: string;
    year: number;
    paid: number;
    pending: number;
    overdue: number;
    payments: PaymentWithPlayer[];
  }

  const monthlyData = useMemo(() => {
    if (selectedTab !== 'monthly') return [] as MonthStats[];
    
    // Filtrar jogadores ativos (não suspensos) da categoria selecionada
    const suspendedPlayerIds = new Set(suspensions.map(s => s.playerId));
    const activePlayers = players.filter(p => 
      p.category === selectedCategory && !suspendedPlayerIds.has(p.id)
    );

    // Derivar range de meses diretamente dos registros existentes no banco
    const now = new Date();
    const monthsSet = new Set<string>();
    monthlyPayments.forEach(p => monthsSet.add(`${p.year}-${String(p.month).padStart(2, '0')}`));
    // Sempre incluir o mês atual mesmo sem registros
    monthsSet.add(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
    const months: Array<{ month: string; year: number }> = Array.from(monthsSet)
      .map(key => ({ year: parseInt(key.split('-')[0]), month: key.split('-')[1] }));

    // Criar mapa de pagamentos existentes
    const paymentsMap = new Map<string, typeof monthlyPayments[0]>();
    monthlyPayments.forEach(payment => {
      const key = `${payment.playerId}-${payment.year}-${payment.month}`;
      paymentsMap.set(key, payment);
    });

    // Gerar estatísticas por mês
    const monthStats: MonthStats[] = months.map(({ month, year }) => {
      const monthDate = new Date(year, parseInt(month) - 1);
      const baseline = new Date(now.getFullYear(), now.getMonth());
      const isOverdueMonth = monthDate < baseline;

      const payments = (activePlayers.map(player => {
        const key = `${player.id}-${year}-${month}`;
        const existingPayment = paymentsMap.get(key);
        const isPrincipalAdmin = player.isAdmin && player.adminType === 'principal';
        const isAdminPendingFromCurrentMonth = isPrincipalAdmin;

        // Jogador não deve mensalidade de meses anteriores à sua admissão.
        const admissionDate = new Date(player.admissionDate);
        const isBeforeAdmission = year < admissionDate.getFullYear()
          || (year === admissionDate.getFullYear() && parseInt(month) < admissionDate.getMonth() + 1);
        if (isBeforeAdmission && !existingPayment) return null;

        if (isAdminPendingFromCurrentMonth) {
          // Keep historical paid records, but stop charging principal admins from the current month onward.
          if (existingPayment?.paid) {
            return {
              id: existingPayment.id,
              playerId: player.id,
              playerName: displayName(player),
              month,
              year,
              amount: existingPayment.amount,
              paid: true,
              paidAt: existingPayment.paidAt,
            };
          }

          return null;
        }
        
        if (existingPayment) {
          return {
            id: existingPayment.id,
            playerId: player.id,
            playerName: displayName(player),
            month,
            year,
            amount: existingPayment.amount,
            paid: existingPayment.paid,
            paidAt: existingPayment.paidAt };
        } else {
          // Criar entrada fictícia para jogador sem registro
          return {
            id: '', // vazio indica que precisa criar
            playerId: player.id,
            playerName: displayName(player),
            month,
            year,
            amount: monthlyFeeAmount,
            paid: false,
            paidAt: undefined };
        }
          }).filter(Boolean)) as PaymentWithPlayer[];

      // Separar e ordenar por status
      const paidPayments = payments
        .filter(p => p.paid)
        .sort((a, b) => {
          const dateA = a.paidAt ? new Date(a.paidAt).getTime() : 0;
          const dateB = b.paidAt ? new Date(b.paidAt).getTime() : 0;
          return dateB - dateA;
        });
      
      const overduePayments = payments
        .filter(p => !p.paid && isOverdueMonth)
        .sort((a, b) => a.playerName.localeCompare(b.playerName));
      
      const pendingPayments = payments
        .filter(p => !p.paid && !isOverdueMonth)
        .sort((a, b) => a.playerName.localeCompare(b.playerName));

      return {
        month,
        year,
        paid: paidPayments.length,
        pending: pendingPayments.length,
        overdue: overduePayments.length,
        payments: [...overduePayments, ...pendingPayments, ...paidPayments] };
    });

    // Filtrar apenas meses que têm jogadores ativos na categoria selecionada
    return monthStats
      .filter(stat => stat.payments.length > 0)
      .sort((a, b) => a.year === b.year ? parseInt(b.month) - parseInt(a.month) : b.year - a.year);
  }, [players, monthlyPayments, suspensions, selectedCategory, selectedTab, monthlyFeeAmount]);

  const handlePaymentPress = (payment: PaymentWithPlayer) => {
    if (payment.paid) return;
    setSelectedPayment(payment);
    setDialogVisible(true);
  };

  const handleConfirmPayment = async () => {
    if (!selectedPayment) return;
    try {
      if (selectedPayment.id === '') {
        // Criar novo registro de pagamento
        await addMonthlyPayment({
          playerId: selectedPayment.playerId,
          month: selectedPayment.month,
          year: selectedPayment.year,
          amount: selectedPayment.amount,
          paid: true,
          paidAt: new Date().toISOString() });
      } else {
        // Atualizar registro existente
        await updateMonthlyPayment(selectedPayment.id, {
          paid: true,
          paidAt: new Date().toISOString() });
      }
      await refreshData();
      setDialogVisible(false);
      const name = selectedPayment.playerName;
      setSelectedPayment(null);
      showSuccess(`Pagamento de ${name} confirmado!`);
    } catch (e) {
      console.error('Erro ao confirmar pagamento', e);
    }
  };

  const toggleMonthlyAccordion = (key: string) => {
    setExpandedMonths(prev => {
      const newSet = new Set(prev);
      if (newSet.has(key)) newSet.delete(key); else newSet.add(key);
      return newSet;
    });
  };

  const monthNames: Record<string,string> = {
    '01': 'Janeiro','02':'Fevereiro','03':'Março','04':'Abril','05':'Maio','06':'Junho','07':'Julho','08':'Agosto','09':'Setembro','10':'Outubro','11':'Novembro','12':'Dezembro'
  };

  const renderMonthAccordion = ({ item: monthStat }: { item: MonthStats }) => {
    const key = `${monthStat.year}-${monthStat.month}`;
    const isExpanded = expandedMonths.has(key);
    const now = new Date();
    const isCurrentOrFuture = new Date(monthStat.year, parseInt(monthStat.month)-1) >= new Date(now.getFullYear(), now.getMonth());
    return (
      <View style={{ marginBottom: 12 }}>
        <TouchableOpacity
          onPress={() => toggleMonthlyAccordion(key)}
          style={{ backgroundColor: Colors.surface, borderRadius: 12, padding: 16 }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <View style={{ marginBottom: 8, alignItems: 'flex-start' }}>
                <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.text }}>
                  {monthNames[monthStat.month]}
                </Text>
                <Text style={{ fontSize: 12, color: Colors.textSecondary }}>
                  {monthStat.year}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 16 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <View style={{ width:8, height:8, borderRadius:4, backgroundColor: Colors.success }} />
                  <Text style={{ fontSize:14, color: Colors.textSecondary }}>
                    {monthStat.paid} {monthStat.paid === 1 ? 'pago' : 'pagos'}
                  </Text>
                </View>
                {monthStat.pending>0 && (
                  <View style={{ flexDirection:'row', alignItems:'center', gap:4 }}>
                    <View style={{ width:8, height:8, borderRadius:4, backgroundColor: Colors.warning }} />
                    <Text style={{ fontSize:14, color: Colors.textSecondary }}>
                      {monthStat.pending} {monthStat.pending === 1 ? 'pendente' : 'pendentes'}
                    </Text>
                  </View>
                )}
                {monthStat.overdue>0 && (
                  <View style={{ flexDirection:'row', alignItems:'center', gap:4 }}>
                    <View style={{ width:8, height:8, borderRadius:4, backgroundColor: Colors.error }} />
                    <Text style={{ fontSize:14, color: Colors.textSecondary }}>
                      {monthStat.overdue} {monthStat.overdue === 1 ? 'atrasado' : 'atrasados'}
                    </Text>
                  </View>
                )}
              </View>
            </View>
            <Ionicons name={isExpanded ? 'chevron-up':'chevron-down'} size={24} color={Colors.text} />
          </View>
        </TouchableOpacity>
        {isExpanded && (
          <View style={{ marginTop:8, gap:8 }}>
            {monthStat.payments.map(payment => {
              const isOverdue = !payment.paid && !isCurrentOrFuture;
              const statusColor = payment.paid ? Colors.success : isOverdue ? Colors.error : Colors.warning;
              const statusText = payment.paid ? 'Pago' : isOverdue ? 'Atrasado' : 'Pendente';
              return (
                <TouchableOpacity
                  key={`${payment.playerId}-${payment.month}-${payment.year}`}
                  onPress={() => handlePaymentPress(payment)}
                  disabled={payment.paid}
                  style={{ backgroundColor: Colors.surface, borderRadius:8, padding:12, flexDirection:'row', alignItems:'center', justifyContent:'space-between', borderLeftWidth:4, borderLeftColor: statusColor, opacity: payment.paid?0.7:1 }}
                >
                  <View style={{ flex:1 }}>
                    <Text style={{ fontSize:16, fontWeight:'600', color: Colors.text }}>{payment.playerName}</Text>
                    <Text style={{ fontSize:14, color: Colors.textSecondary, marginTop:2 }}>{formatCurrency(payment.amount)}</Text>
                    {payment.paid && payment.paidAt && (
                      <Text style={{ fontSize:12, color: Colors.textSecondary, marginTop:2 }}>
                        {format(new Date(payment.paidAt), 'dd/MM/yyyy HH:mm')}
                      </Text>
                    )}
                  </View>
                  <View style={{ flexDirection:'row', alignItems:'center', gap:8 }}>
                    <View style={{ backgroundColor: statusColor+'20', paddingHorizontal:8, paddingVertical:4, borderRadius:6 }}>
                      <Text style={{ fontSize:12, color: statusColor, fontWeight:'600' }}>{statusText}</Text>
                    </View>
                    {!payment.paid && <Ionicons name="checkmark-circle-outline" size={24} color={Colors.textSecondary} />}
                    {payment.paid && <Ionicons name="checkmark-circle" size={24} color={Colors.success} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>
    );
  };

  const renderMonthlyTab = () => (
    <View>
      {/* Category Tabs */}
      <View style={{ flexDirection:'row', backgroundColor: Colors.surface, borderRadius:12, padding:4, marginBottom:16 }}>
        <TouchableOpacity onPress={()=>setSelectedCategory('novos')} style={{ flex:1, paddingVertical:10, borderRadius:8, backgroundColor: selectedCategory==='novos'?Colors.primary:'transparent', alignItems:'center' }}>
          <Text style={{ fontSize:14, fontWeight:'600', color: selectedCategory==='novos'?Colors.background:Colors.textSecondary }}>+Novos</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={()=>setSelectedCategory('veteranos')} style={{ flex:1, paddingVertical:10, borderRadius:8, backgroundColor: selectedCategory==='veteranos'?Colors.primary:'transparent', alignItems:'center' }}>
          <Text style={{ fontSize:14, fontWeight:'600', color: selectedCategory==='veteranos'?Colors.background:Colors.textSecondary }}>Veteranos</Text>
        </TouchableOpacity>
      </View>
      <FlatList
        data={monthlyData}
        renderItem={renderMonthAccordion}
        keyExtractor={item => `${item.year}-${item.month}`}
        scrollEnabled={false}
        ListEmptyComponent={<Text style={{ color: Colors.textSecondary, textAlign:'center', marginTop:32 }}>Nenhuma mensalidade encontrada</Text>}
      />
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
          gap: 16 }}>
          <TouchableOpacity onPress={() => router.replace('/(tabs)/financial')}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>

          <Text style={{
            fontSize: 24,
            fontWeight: 'bold',
            color: Colors.text,
            flex: 1 }}>
            {isIncome ? 'Entradas' : 'Saídas'}
          </Text>
        </View>

        {/* Tabs - Only show for income */}
        {isIncome && (
          <View style={{
            paddingHorizontal: 16,
            marginBottom: 16 }}>
            <View style={{
              flexDirection: 'row',
              backgroundColor: Colors.surface,
              borderRadius: 12,
              padding: 4 }}>
              <TouchableOpacity
                onPress={() => setSelectedTab('all')}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  backgroundColor: selectedTab === 'all' ? Colors.primary : 'transparent',
                  borderRadius: 8,
                  alignItems: 'center' }}
              >
                <Text style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: selectedTab === 'all' ? Colors.background : Colors.textSecondary }}>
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
                  alignItems: 'center' }}
              >
                <Text style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: selectedTab === 'monthly' ? Colors.background : Colors.textSecondary }}>
                  Mensalidades
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Content */}
        <ScrollView
          style={{ flex:1 }}
          contentContainerStyle={{ padding:16, paddingBottom:120 }}
          showsVerticalScrollIndicator={false}
        >
          {isLoading ? (
            <View style={{ gap: 12 }}>
              <Skeleton width={150} height={20} style={{ marginBottom: 8 }} />
              <SkeletonListItem />
              <SkeletonListItem />
              <SkeletonListItem />
              <SkeletonListItem />
              <SkeletonListItem />
              <SkeletonListItem />
            </View>
          ) : (
            <>
              {selectedTab === 'all' && renderAllTransactions()}
              {selectedTab === 'monthly' && renderMonthlyTab()}
            </>
          )}
        </ScrollView>

        {/* Floating Action Button */}
        {selectedTab === 'all' && (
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
              elevation: 8 }}
          >
            <Ionicons name="add" size={28} color={Colors.background} />
          </TouchableOpacity>
        )}
        {selectedPayment && (
          <MonthlyPaymentDialog
            visible={dialogVisible}
            playerName={selectedPayment.playerName}
            month={selectedPayment.month}
            year={selectedPayment.year}
            amount={selectedPayment.amount}
            onConfirm={handleConfirmPayment}
            onCancel={() => { setDialogVisible(false); setSelectedPayment(null); }}
          />
        )}
        {selectedPendingTransaction && (
          <Dialog
            visible={pendingTxDialogVisible}
            title={isIncome ? 'Confirmar entrada' : 'Confirmar saída'}
            content={
              <View style={{ gap: 12 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ fontSize: 14, color: Colors.textSecondary }}>Descrição:</Text>
                  <Text style={{ fontSize: 14, color: Colors.text, fontWeight: '600' }}>{selectedPendingTransaction.description}</Text>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ fontSize: 14, color: Colors.textSecondary }}>Data:</Text>
                  <Text style={{ fontSize: 14, color: Colors.text }}>{format(new Date(selectedPendingTransaction.date), 'dd/MM/yyyy HH:mm')}</Text>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ fontSize: 14, color: Colors.textSecondary }}>Valor:</Text>
                  <Text style={{ fontSize: 16, color: isIncome ? Colors.success : Colors.error, fontWeight: '700' }}>{formatCurrency(selectedPendingTransaction.amount)}</Text>
                </View>
              </View>
            }
            cancelText="Cancelar"
            onCancel={() => { setPendingTxDialogVisible(false); setSelectedPendingTransaction(null); }}
            actions={[
              {
                label: 'Confirmar',
                onPress: async () => {
                  try {
                    if (!selectedPendingTransaction || deletingRef.current) return;
                    deletingRef.current = true;
                    const transaction = selectedPendingTransaction;
                    setPendingTxDialogVisible(false);
                    setSelectedPendingTransaction(null);
                    await updateFinancialTransaction(transaction.id, { status: 'finished' });
                    await refreshData();
                    if (transaction.type === 'income') {
                      showSuccess('Entrada pendente marcada como paga!');
                    } else {
                      showSuccess('Saída pendente confirmada!');
                    }
                  } catch (e: any) {
                    console.error('Erro ao confirmar transação pendente', e);
                    showError(e?.message || 'Não foi possível confirmar. Tente novamente.');
                  } finally {
                    deletingRef.current = false;
                  }
                },
                variant: 'success' },
              {
                label: 'Remover',
                onPress: async () => {
                  try {
                    if (!selectedPendingTransaction || deletingRef.current) return;
                    deletingRef.current = true;
                    const transaction = selectedPendingTransaction;
                    setPendingTxDialogVisible(false);
                    setSelectedPendingTransaction(null);
                    await deleteFinancialTransaction(transaction.id);
                    await refreshData();
                    if (transaction.type === 'income') {
                      showSuccess('Entrada pendente removida!');
                    } else {
                      showSuccess('Saída pendente removida!');
                    }
                  } catch (e: any) {
                    console.error('Erro ao remover transação pendente', e);
                    showError(e?.message || 'Não foi possível remover. Tente novamente.');
                  } finally {
                    deletingRef.current = false;
                  }
                },
                variant: 'destructive' }
            ]}
          />
        )}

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
        visible={deleteTransactionDialog.visible}
        title="Excluir"
        message={
          deleteTransactionDialog.transaction?.category === 'monthly_fee'
            ? 'Excluir esta entrada irá reverter a mensalidade para pendente.'
            : `Deseja excluir esta ${isIncome ? 'entrada' : 'saída'}?`
        }
        variant="destructive"
        confirmText="Excluir"
        cancelText="Cancelar"
        onConfirm={handleConfirmDeleteTransaction}
        onCancel={() => setDeleteTransactionDialog({ visible: false, transaction: null })}
      />
      </View>
    </>
  );
}
