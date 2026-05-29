import React from 'react';
import { ScrollView, View, Text, TouchableOpacity, Image, Modal, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Dialog from '@/components/ui/Dialog';
import { useApp } from '@/contexts/AppContext';
import { displayName } from '@/helpers/player';
import { isoToBrDate } from '@/helpers/mask';
import { maskCPF, unmaskDigits, maskDateBR, validateDateBR, brToIsoDate } from '@/utils/mask';
import { fetchBrazilSeriesATeamsAndBTeams, BrazilianTeamOption } from '@/utils/brazilTeams';

type PeriodFilter = 'all';
type CategoryFilter = 'all' | 'novos' | 'veteranos';
type SortOrder = 'desc' | 'asc';

type SortKey =
  | 'presence'
  | 'victory'
  | 'defeat'
  | 'draw'
  | 'goals'
  | 'manOfTheMatch'
  | 'monthlyPayment'
  | 'yellowCard'
  | 'redCard'
  | 'ownGoal'
  | 'admissionDate';

type ReportRow = {
  playerId: string;
  fullName: string;
  cpf: string;
  category: 'novos' | 'veteranos';
  favoriteTeam: string;
  position: string;
  admissionDate: string;
  presence: number;
  victory: number;
  defeat: number;
  draw: number;
  goals: number;
  manOfTheMatch: number;
  monthlyPayment: number;
  yellowCard: number;
  redCard: number;
  ownGoal: number;
};

type ColumnKey = 'admissionDate' | 'category' | 'favoriteTeam' | 'position' | 'fullName' | 'cpf';

const SORT_OPTIONS: Array<{ key: SortKey; label: string }> = [
  { key: 'presence', label: 'Presença' },
  { key: 'victory', label: 'Vitória' },
  { key: 'defeat', label: 'Derrotas' },
  { key: 'draw', label: 'Empate' },
  { key: 'goals', label: 'Gols' },
  { key: 'manOfTheMatch', label: 'Craque do jogo' },
  { key: 'monthlyPayment', label: 'Mensalidade paga' },
  { key: 'yellowCard', label: 'Cartão amarelo' },
  { key: 'redCard', label: 'Cartão vermelho' },
  { key: 'ownGoal', label: 'Gol contra' },
  { key: 'admissionDate', label: 'Data de admissão' },
];

const POSITION_OPTIONS = [
  'Goleiro',
  'Zagueiro',
  'Lateral esquerdo',
  'Lateral direito',
  'Volante',
  'Meio-campo',
  'Atacante',
];

const COLUMN_LABEL: Record<ColumnKey, string> = {
  admissionDate: 'Data',
  category: 'Categoria',
  favoriteTeam: 'Time do coração',
  position: 'Posição',
  fullName: 'Nome completo',
  cpf: 'CPF',
};

const COLUMN_WIDTH: Record<ColumnKey, number> = {
  admissionDate: 110,
  category: 110,
  favoriteTeam: 170,
  position: 140,
  fullName: 220,
  cpf: 145,
};

const getPeriodStartDate = (period: PeriodFilter): Date | null => {
  return null;
};

const dateFromMonthYear = (month: string | number, year: number): Date => {
  const m = typeof month === 'number' ? month : parseInt(month, 10);
  return new Date(year, Math.max(0, m - 1), 1);
};

export default function ReportsScreen() {
  const { user, players, matches, monthlyPayments } = useApp();
  const PAGE_SIZE = 15;

  const [period, setPeriod] = React.useState<PeriodFilter>('all');
  const [category, setCategory] = React.useState<CategoryFilter>('all');
  const [showDateRangeFilters, setShowDateRangeFilters] = React.useState(true);
  const [showPlayerTextFilters, setShowPlayerTextFilters] = React.useState(true);
  const [startDateFilter, setStartDateFilter] = React.useState('');
  const [endDateFilter, setEndDateFilter] = React.useState('');
  const [favoriteTeamFilter, setFavoriteTeamFilter] = React.useState('');
  const [positionFilter, setPositionFilter] = React.useState('');
  const [fullNameFilter, setFullNameFilter] = React.useState('');
  const [cpfFilter, setCpfFilter] = React.useState('');
  const [sortBy, setSortBy] = React.useState<SortKey>('presence');
  const [sortOrder, setSortOrder] = React.useState<SortOrder>('desc');
  const [currentPage, setCurrentPage] = React.useState(1);
  const [sortSelectDialog, setSortSelectDialog] = React.useState<null | 'sortBy' | 'sortOrder'>(null);
  const [teamsModalVisible, setTeamsModalVisible] = React.useState(false);
  const [positionDialogVisible, setPositionDialogVisible] = React.useState(false);
  const [teamOptions, setTeamOptions] = React.useState<BrazilianTeamOption[]>([]);
  const [teamsLoading, setTeamsLoading] = React.useState(false);
  const [teamsError, setTeamsError] = React.useState('');
  const [selectedRow, setSelectedRow] = React.useState<ReportRow | null>(null);

  const selectedTeam = React.useMemo(
    () => teamOptions.find((team) => team.name === favoriteTeamFilter) || null,
    [teamOptions, favoriteTeamFilter]
  );

  React.useEffect(() => {
    let isMounted = true;

    const loadTeams = async () => {
      setTeamsLoading(true);
      setTeamsError('');
      try {
        const teams = await fetchBrazilSeriesATeamsAndBTeams();
        if (isMounted) setTeamOptions(teams);
      } catch (_error) {
        if (isMounted) {
          setTeamOptions([]);
          setTeamsError('Nao foi possivel carregar os times da Serie A/B. Tente novamente.');
        }
      } finally {
        if (isMounted) setTeamsLoading(false);
      }
    };

    loadTeams();
    return () => {
      isMounted = false;
    };
  }, []);

  const selectedSortLabel = React.useMemo(() => {
    return SORT_OPTIONS.find((o) => o.key === sortBy)?.label || 'Presença';
  }, [sortBy]);

  const selectedSortOrderLabel = React.useMemo(() => {
    if (sortBy === 'admissionDate') {
      return sortOrder === 'desc' ? 'Mais recente' : 'Menos recente';
    }
    return sortOrder === 'desc' ? 'Maior' : 'Menor';
  }, [sortBy, sortOrder]);

  const manualStartDate = React.useMemo(() => {
    if (!startDateFilter || !validateDateBR(startDateFilter)) return null;
    return new Date(`${brToIsoDate(startDateFilter)}T00:00:00`);
  }, [startDateFilter]);

  const manualEndDate = React.useMemo(() => {
    if (!endDateFilter || !validateDateBR(endDateFilter)) return null;
    return new Date(`${brToIsoDate(endDateFilter)}T23:59:59`);
  }, [endDateFilter]);

  const reportRows = React.useMemo<ReportRow[]>(() => {
    const periodStart = getPeriodStartDate(period);
    const activeStart = manualStartDate || periodStart;
    const activeEnd = manualEndDate;

    const filteredMatches = matches.filter((match) => {
      if (category !== 'all' && match.category !== category) return false;
      const matchDate = new Date(match.date);
      if (activeStart && matchDate < activeStart) return false;
      if (activeEnd && matchDate > activeEnd) return false;
      return true;
    });

    const filteredPlayers = players.filter((player) => {
      if (category !== 'all' && player.category !== category) return false;
      if (favoriteTeamFilter.trim() && (player.favoriteTeamName || '') !== favoriteTeamFilter.trim()) {
        return false;
      }
      if (positionFilter.trim() && (player.position || '') !== positionFilter.trim()) {
        return false;
      }
      if (fullNameFilter.trim() && !player.fullName.toLowerCase().includes(fullNameFilter.trim().toLowerCase())) {
        return false;
      }
      if (unmaskDigits(cpfFilter).trim() && !unmaskDigits(player.cpf).includes(unmaskDigits(cpfFilter))) {
        return false;
      }
      return true;
    });

    const rows = filteredPlayers.map((player) => {
      let presence = 0;
      let victory = 0;
      let defeat = 0;
      let draw = 0;
      let goals = 0;
      let manOfTheMatch = 0;
      let yellowCard = 0;
      let redCard = 0;
      let ownGoal = 0;

      filteredMatches.forEach((match) => {
        const team1Starters = (match.lineup.team1Starters || match.lineup.starters || []) as string[];
        const team1Subs = (match.lineup.team1Substitutes || match.lineup.substitutes || []) as string[];
        const team2Starters = (match.lineup.team2Starters || []) as string[];
        const team2Subs = (match.lineup.team2Substitutes || []) as string[];

        const inTeam1 = team1Starters.includes(player.id) || team1Subs.includes(player.id);
        const inTeam2 = team2Starters.includes(player.id) || team2Subs.includes(player.id);

        if (!inTeam1 && !inTeam2) return;

        presence += 1;
        if ((inTeam1 && match.result === 'win') || (inTeam2 && match.result === 'loss')) {
          victory += 1;
        }
        if ((inTeam1 && match.result === 'loss') || (inTeam2 && match.result === 'win')) {
          defeat += 1;
        }
        if (match.result === 'draw') {
          draw += 1;
        }

        goals += (match.lineup.goalScorers || []).reduce((acc, gs) => {
          return gs.playerId === player.id ? acc + gs.goals : acc;
        }, 0);

        ownGoal += ((match.lineup.ownGoals || []) as Array<{ playerId: string; goals: number }>).reduce((acc, gs) => {
          return gs.playerId === player.id ? acc + gs.goals : acc;
        }, 0);

        if ((match.lineup.yellowCards || []).includes(player.id)) {
          yellowCard += 1;
        }
        if ((match.lineup.redCards || []).includes(player.id)) {
          redCard += 1;
        }
        if (match.manOfTheMatchId === player.id) {
          manOfTheMatch += 1;
        }
      });

      const monthlyPayment = monthlyPayments.filter((p) => {
        if (p.playerId !== player.id || !p.paid) return false;
        const paymentDate = p.paidAt ? new Date(p.paidAt) : dateFromMonthYear(p.month, p.year);
        if (activeStart && paymentDate < activeStart) return false;
        if (activeEnd && paymentDate > activeEnd) return false;
        return true;
      }).length;

      return {
        playerId: player.id,
        fullName: player.fullName,
        cpf: player.cpf,
        category: player.category,
        favoriteTeam: player.favoriteTeamName || '—',
        position: player.position || '—',
        admissionDate: player.admissionDate,
        presence,
        victory,
        defeat,
        draw,
        goals,
        manOfTheMatch,
        monthlyPayment,
        yellowCard,
        redCard,
        ownGoal,
      };
    });

    return rows.sort((a, b) => {
      if (sortBy === 'admissionDate') {
        const diff = new Date(b.admissionDate).getTime() - new Date(a.admissionDate).getTime();
        return sortOrder === 'desc' ? diff : -diff;
      }
      const diff = (b[sortBy] as number) - (a[sortBy] as number);
      return sortOrder === 'desc' ? diff : -diff;
    });
  }, [
    players,
    matches,
    monthlyPayments,
    period,
    category,
    manualStartDate,
    manualEndDate,
    favoriteTeamFilter,
    positionFilter,
    fullNameFilter,
    cpfFilter,
    sortBy,
    sortOrder,
  ]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [period, category, startDateFilter, endDateFilter, favoriteTeamFilter, positionFilter, fullNameFilter, cpfFilter, sortBy, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(reportRows.length / PAGE_SIZE));
  const pagedRows = React.useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return reportRows.slice(start, start + PAGE_SIZE);
  }, [reportRows, currentPage]);

  React.useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const visibleColumns = React.useMemo<ColumnKey[]>(() => {
    const cols: ColumnKey[] = ['fullName', 'cpf'];

    if (period !== 'all' || startDateFilter.trim() || endDateFilter.trim()) cols.push('admissionDate');
    if (category !== 'all') cols.push('category');
    if (favoriteTeamFilter.trim()) cols.push('favoriteTeam');
    if (positionFilter.trim()) cols.push('position');

    return cols;
  }, [period, category, favoriteTeamFilter, positionFilter, startDateFilter, endDateFilter]);

  const formatCategory = (value: 'novos' | 'veteranos') => (value === 'novos' ? '+Novos' : 'Veteranos');

  const getCellValue = (row: ReportRow, col: ColumnKey) => {
    if (col === 'fullName') return row.fullName;
    if (col === 'cpf') return maskCPF(row.cpf);
    if (col === 'category') return formatCategory(row.category);
    if (col === 'favoriteTeam') return row.favoriteTeam;
    if (col === 'position') return row.position;
    return isoToBrDate(row.admissionDate);
  };

  if (!user?.isAdmin) {
    return (
      <>
        <StatusBar style="light" />
        <View style={{ flex: 1, backgroundColor: Colors.background }}>
          <View
            style={{
              paddingTop: 60,
              paddingHorizontal: 16,
              paddingBottom: 16,
              backgroundColor: Colors.surface,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
              <Ionicons name="arrow-back" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={{ fontSize: 20, fontWeight: 'bold', color: Colors.text }}>Relatórios</Text>
          </View>
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
            <Text style={{ color: Colors.textSecondary, textAlign: 'center' }}>
              Apenas administradores podem acessar este menu.
            </Text>
          </View>
        </View>
      </>
    );
  }

  return (
    <>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        <View
          style={{
            paddingTop: 60,
            paddingHorizontal: 16,
            paddingBottom: 16,
            backgroundColor: Colors.surface,
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <Text style={{ fontSize: 20, fontWeight: 'bold', color: Colors.text }}>Relatórios</Text>
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
          <Card style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 12 }}>Filtros</Text>

            <Text style={{ fontSize: 12, color: Colors.textSecondary, marginBottom: 8 }}>Categoria</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
              {(['all', 'novos', 'veteranos'] as const).map((key) => {
                const active = category === key;
                const label = key === 'all' ? 'Todas' : key === 'novos' ? '+Novos' : 'Veteranos';
                return (
                  <TouchableOpacity
                    key={key}
                    onPress={() => setCategory(key)}
                    style={{
                      paddingVertical: 8,
                      paddingHorizontal: 12,
                      borderRadius: 8,
                      backgroundColor: active ? Colors.primary : Colors.surface,
                      borderWidth: active ? 0 : 1,
                      borderColor: Colors.border,
                    }}
                  >
                    <Text style={{ color: active ? Colors.background : Colors.text, fontSize: 12, fontWeight: '600' }}>{label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={{ fontSize: 12, color: Colors.textSecondary, marginBottom: 8 }}>Período</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              {([
                { key: 'all', label: 'Todo período' },
              ] as Array<{ key: PeriodFilter; label: string }>).map((opt) => {
                const active = period === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => setPeriod(opt.key)}
                    style={{
                      paddingVertical: 8,
                      paddingHorizontal: 12,
                      borderRadius: 8,
                      backgroundColor: active ? Colors.primary : Colors.surface,
                      borderWidth: active ? 0 : 1,
                      borderColor: Colors.border,
                    }}
                  >
                    <Text style={{ color: active ? Colors.background : Colors.text, fontSize: 12, fontWeight: '600' }}>{opt.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              onPress={() => setShowDateRangeFilters((prev) => !prev)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderWidth: 1,
                borderColor: Colors.border,
                borderRadius: 10,
                paddingVertical: 10,
                paddingHorizontal: 12,
                marginBottom: 10,
                backgroundColor: Colors.surface,
              }}
            >
              <Text style={{ color: Colors.text, fontSize: 14, fontWeight: '600' }}>Data inicial e data final</Text>
              <Ionicons name={showDateRangeFilters ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
            </TouchableOpacity>

            {showDateRangeFilters ? (
              <View>
                <Input
                  label="Data inicial"
                  value={startDateFilter}
                  onChangeText={(text) => setStartDateFilter(maskDateBR(text))}
                  placeholder="dd/mm/aaaa"
                  keyboardType="numeric"
                  maxLength={10}
                  leftIcon="calendar-outline"
                />

                <Input
                  label="Data final"
                  value={endDateFilter}
                  onChangeText={(text) => setEndDateFilter(maskDateBR(text))}
                  placeholder="dd/mm/aaaa"
                  keyboardType="numeric"
                  maxLength={10}
                  leftIcon="calendar-outline"
                />
              </View>
            ) : null}

            <TouchableOpacity
              onPress={() => setShowPlayerTextFilters((prev) => !prev)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderWidth: 1,
                borderColor: Colors.border,
                borderRadius: 10,
                paddingVertical: 10,
                paddingHorizontal: 12,
                marginBottom: 10,
                backgroundColor: Colors.surface,
              }}
            >
              <Text style={{ color: Colors.text, fontSize: 14, fontWeight: '600' }}>Outros filtros</Text>
              <Ionicons name={showPlayerTextFilters ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
            </TouchableOpacity>

            {showPlayerTextFilters ? (
              <View>
                <Text style={{ fontSize: 14, fontWeight: '500', color: Colors.text, marginBottom: 8 }}>Time do coração</Text>
                <TouchableOpacity
                  onPress={() => setTeamsModalVisible(true)}
                  style={{
                    backgroundColor: Colors.surface,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: Colors.border,
                    padding: 12,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 16,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    {selectedTeam?.badgeUrl ? (
                      <Image
                        source={{ uri: selectedTeam.badgeUrl }}
                        style={{ width: 28, height: 28, marginRight: 10 }}
                        resizeMode="contain"
                      />
                    ) : null}
                    <Text style={{ color: selectedTeam ? Colors.text : Colors.textSecondary, fontSize: 15, flex: 1 }}>
                      {selectedTeam ? selectedTeam.name : teamsLoading ? 'Carregando times...' : 'Selecionar time'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-down" size={20} color={Colors.textSecondary} />
                </TouchableOpacity>

                {selectedTeam ? (
                  <View style={{ marginTop: -10, marginBottom: 16, flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ fontSize: 12, color: Colors.textSecondary }}>
                      {selectedTeam.league === 'serie_a' ? 'Serie A' : 'Serie B'}
                    </Text>
                  </View>
                ) : null}

                <Text style={{ fontSize: 14, fontWeight: '500', color: Colors.text, marginBottom: 8 }}>Posição</Text>
                <TouchableOpacity
                  onPress={() => setPositionDialogVisible(true)}
                  style={{
                    backgroundColor: Colors.surface,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: Colors.border,
                    paddingHorizontal: 12,
                    paddingVertical: 14,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 16,
                  }}
                >
                  <Text style={{ color: positionFilter ? Colors.text : Colors.textSecondary, fontSize: 15 }}>
                    {positionFilter || 'Selecionar posição'}
                  </Text>
                  <Ionicons name="chevron-down" size={20} color={Colors.textSecondary} />
                </TouchableOpacity>
                <Input
                  label="Nome completo"
                  value={fullNameFilter}
                  onChangeText={setFullNameFilter}
                  placeholder="Digite o nome completo"
                  leftIcon="person-outline"
                />
                <Input
                  label="CPF"
                  value={cpfFilter}
                  onChangeText={(text) => setCpfFilter(maskCPF(text))}
                  placeholder="Digite o CPF"
                  keyboardType="numeric"
                  maxLength={14}
                  leftIcon="card-outline"
                />
              </View>
            ) : null}
          </Card>

          <Card style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 12 }}>Ordenar por</Text>

            <TouchableOpacity
              onPress={() => setSortSelectDialog('sortBy')}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderWidth: 1,
                borderColor: Colors.border,
                borderRadius: 10,
                paddingVertical: 12,
                paddingHorizontal: 12,
                marginBottom: 10,
                backgroundColor: Colors.surface,
              }}
            >
              <View>
                <Text style={{ fontSize: 12, color: Colors.textSecondary, marginBottom: 2 }}>Campo</Text>
                <Text style={{ fontSize: 14, color: Colors.text, fontWeight: '600' }}>{selectedSortLabel}</Text>
              </View>
              <Ionicons name="chevron-down" size={18} color={Colors.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setSortSelectDialog('sortOrder')}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderWidth: 1,
                borderColor: Colors.border,
                borderRadius: 10,
                paddingVertical: 12,
                paddingHorizontal: 12,
                backgroundColor: Colors.surface,
              }}
            >
              <View>
                <Text style={{ fontSize: 12, color: Colors.textSecondary, marginBottom: 2 }}>Ordem</Text>
                <Text style={{ fontSize: 14, color: Colors.text, fontWeight: '600' }}>{selectedSortOrderLabel}</Text>
              </View>
              <Ionicons name="chevron-down" size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
          </Card>

          <Card>
            <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 12 }}>Resultados ({reportRows.length})</Text>

            {reportRows.length === 0 ? (
              <Text style={{ color: Colors.textSecondary, fontSize: 13 }}>Nenhum resultado encontrado com os filtros aplicados.</Text>
            ) : (
              <>
                <ScrollView horizontal showsHorizontalScrollIndicator>
                  <View>
                    <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: Colors.border }}>
                      {visibleColumns.map((col) => (
                        <View key={col} style={{ width: COLUMN_WIDTH[col], paddingVertical: 10, paddingHorizontal: 8 }}>
                          <Text style={{ color: Colors.textSecondary, fontSize: 12, fontWeight: '700' }}>{COLUMN_LABEL[col]}</Text>
                        </View>
                      ))}
                    </View>

                    {pagedRows.map((row) => (
                      <TouchableOpacity
                        key={row.playerId}
                        onPress={() => setSelectedRow(row)}
                        style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: Colors.border }}
                      >
                        {visibleColumns.map((col) => (
                          <View key={col} style={{ width: COLUMN_WIDTH[col], paddingVertical: 12, paddingHorizontal: 8 }}>
                            <Text style={{ color: Colors.text, fontSize: 13 }} numberOfLines={1} ellipsizeMode="tail">
                              {getCellValue(row, col)}
                            </Text>
                          </View>
                        ))}
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>

                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, marginTop: 12 }}>
                  <TouchableOpacity
                    onPress={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 17,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: currentPage === 1 ? Colors.surface : Colors.primary,
                    }}
                  >
                    <Ionicons name="chevron-back" size={18} color={currentPage === 1 ? Colors.textSecondary : Colors.background} />
                  </TouchableOpacity>

                  <Text style={{ color: Colors.text, fontSize: 13, fontWeight: '600' }}>
                    {currentPage} / {totalPages}
                  </Text>

                  <TouchableOpacity
                    onPress={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 17,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: currentPage === totalPages ? Colors.surface : Colors.primary,
                    }}
                  >
                    <Ionicons name="chevron-forward" size={18} color={currentPage === totalPages ? Colors.textSecondary : Colors.background} />
                  </TouchableOpacity>
                </View>
              </>
            )}
          </Card>
        </ScrollView>
      </View>

      <Dialog
        visible={!!selectedRow}
        title={selectedRow ? displayName(players.find((p) => p.id === selectedRow.playerId)) : 'Detalhes'}
        singleButton
        confirmText="Fechar"
        onConfirm={() => setSelectedRow(null)}
        onCancel={() => setSelectedRow(null)}
        content={
          selectedRow ? (
            <View style={{ gap: 6 }}>
              <Text style={{ color: Colors.textSecondary, fontSize: 13 }}>Data: <Text style={{ color: Colors.text }}>{isoToBrDate(selectedRow.admissionDate)}</Text></Text>
              <Text style={{ color: Colors.textSecondary, fontSize: 13 }}>Categoria: <Text style={{ color: Colors.text }}>{formatCategory(selectedRow.category)}</Text></Text>
              <Text style={{ color: Colors.textSecondary, fontSize: 13 }}>Time do coração: <Text style={{ color: Colors.text }}>{selectedRow.favoriteTeam}</Text></Text>
              <Text style={{ color: Colors.textSecondary, fontSize: 13 }}>Posição: <Text style={{ color: Colors.text }}>{selectedRow.position}</Text></Text>
              <Text style={{ color: Colors.textSecondary, fontSize: 13 }}>Nome completo: <Text style={{ color: Colors.text }}>{selectedRow.fullName}</Text></Text>
              <Text style={{ color: Colors.textSecondary, fontSize: 13 }}>CPF: <Text style={{ color: Colors.text }}>{maskCPF(selectedRow.cpf)}</Text></Text>
              <View style={{ height: 1, backgroundColor: Colors.border, marginVertical: 8 }} />
              <Text style={{ color: Colors.textSecondary, fontSize: 13 }}>Presença: <Text style={{ color: Colors.text }}>{selectedRow.presence}</Text></Text>
              <Text style={{ color: Colors.textSecondary, fontSize: 13 }}>Vitória: <Text style={{ color: Colors.text }}>{selectedRow.victory}</Text></Text>
              <Text style={{ color: Colors.textSecondary, fontSize: 13 }}>Derrotas: <Text style={{ color: Colors.text }}>{selectedRow.defeat}</Text></Text>
              <Text style={{ color: Colors.textSecondary, fontSize: 13 }}>Empate: <Text style={{ color: Colors.text }}>{selectedRow.draw}</Text></Text>
              <Text style={{ color: Colors.textSecondary, fontSize: 13 }}>Gols: <Text style={{ color: Colors.text }}>{selectedRow.goals}</Text></Text>
              <Text style={{ color: Colors.textSecondary, fontSize: 13 }}>Craque do jogo: <Text style={{ color: Colors.text }}>{selectedRow.manOfTheMatch}</Text></Text>
              <Text style={{ color: Colors.textSecondary, fontSize: 13 }}>Mensalidade paga: <Text style={{ color: Colors.text }}>{selectedRow.monthlyPayment}</Text></Text>
              <Text style={{ color: Colors.textSecondary, fontSize: 13 }}>Cartão amarelo: <Text style={{ color: Colors.text }}>{selectedRow.yellowCard}</Text></Text>
              <Text style={{ color: Colors.textSecondary, fontSize: 13 }}>Cartão vermelho: <Text style={{ color: Colors.text }}>{selectedRow.redCard}</Text></Text>
              <Text style={{ color: Colors.textSecondary, fontSize: 13 }}>Gol contra: <Text style={{ color: Colors.text }}>{selectedRow.ownGoal}</Text></Text>
            </View>
          ) : null
        }
      />

      <Dialog
        visible={!!sortSelectDialog}
        title={sortSelectDialog === 'sortBy' ? 'Ordenar Por' : 'Ordem'}
        actions={
          sortSelectDialog === 'sortBy'
            ? [
                ...SORT_OPTIONS.map((option) => ({
                  label: option.label,
                  variant: sortBy === option.key ? ('info' as const) : undefined,
                  onPress: () => {
                    setSortBy(option.key);
                    setSortOrder('desc');
                    setSortSelectDialog(null);
                  },
                })),
                {
                  label: 'Cancelar',
                  variant: 'warning' as const,
                  onPress: () => setSortSelectDialog(null),
                },
              ]
            : [
                {
                  label: sortBy === 'admissionDate' ? 'Mais recente' : 'Maior',
                  variant: sortOrder === 'desc' ? ('info' as const) : undefined,
                  onPress: () => {
                    setSortOrder('desc');
                    setSortSelectDialog(null);
                  },
                },
                {
                  label: sortBy === 'admissionDate' ? 'Menos recente' : 'Menor',
                  variant: sortOrder === 'asc' ? ('info' as const) : undefined,
                  onPress: () => {
                    setSortOrder('asc');
                    setSortSelectDialog(null);
                  },
                },
                {
                  label: 'Cancelar',
                  variant: 'warning' as const,
                  onPress: () => setSortSelectDialog(null),
                },
              ]
        }
      />

      <Dialog
        visible={positionDialogVisible}
        title="Selecionar posição"
        actions={[
          {
            label: 'Todas',
            variant: !positionFilter ? ('info' as const) : undefined,
            onPress: () => {
              setPositionFilter('');
              setPositionDialogVisible(false);
            },
          },
          ...POSITION_OPTIONS.map((position) => ({
            label: position,
            variant: positionFilter === position ? ('info' as const) : undefined,
            onPress: () => {
              setPositionFilter(position);
              setPositionDialogVisible(false);
            },
          })),
          {
            label: 'Cancelar',
            variant: 'warning' as const,
            onPress: () => setPositionDialogVisible(false),
          },
        ]}
      />

      <Modal
        visible={teamsModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setTeamsModalVisible(false)}
      >
        <View style={{ flex: 1, backgroundColor: '#00000066', justifyContent: 'flex-end' }}>
          <View
            style={{
              backgroundColor: Colors.surface,
              borderTopLeftRadius: 16,
              borderTopRightRadius: 16,
              maxHeight: '75%',
              paddingHorizontal: 16,
              paddingTop: 16,
              paddingBottom: 24,
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.text }}>Selecione o time</Text>
              <TouchableOpacity onPress={() => setTeamsModalVisible(false)}>
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {teamsLoading ? (
              <View style={{ paddingVertical: 24, alignItems: 'center' }}>
                <ActivityIndicator color={Colors.primary} />
                <Text style={{ marginTop: 8, color: Colors.textSecondary }}>Carregando times...</Text>
              </View>
            ) : teamsError ? (
              <View style={{ paddingVertical: 24, alignItems: 'center' }}>
                <Text style={{ color: Colors.error, textAlign: 'center' }}>{teamsError}</Text>
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                <TouchableOpacity
                  onPress={() => {
                    setFavoriteTeamFilter('');
                    setTeamsModalVisible(false);
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 10,
                    borderBottomWidth: 1,
                    borderBottomColor: Colors.border,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: Colors.text, fontSize: 15, fontWeight: '600' }}>Todos</Text>
                    <Text style={{ color: Colors.textSecondary, fontSize: 12 }}>Sem time filtrado</Text>
                  </View>
                </TouchableOpacity>

                {teamOptions.map((team) => (
                  <TouchableOpacity
                    key={`${team.league}-${team.id}`}
                    onPress={() => {
                      setFavoriteTeamFilter(team.name);
                      setTeamsModalVisible(false);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 10,
                      borderBottomWidth: 1,
                      borderBottomColor: Colors.border,
                    }}
                  >
                    <Image
                      source={{ uri: team.badgeUrl }}
                      style={{ width: 28, height: 28, marginRight: 12 }}
                      resizeMode="contain"
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: Colors.text, fontSize: 15, fontWeight: '600' }}>{team.name}</Text>
                      <Text style={{ color: Colors.textSecondary, fontSize: 12 }}>
                        {team.league === 'serie_a' ? 'Serie A' : 'Serie B'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}
