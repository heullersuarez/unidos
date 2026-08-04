import React, { useMemo, useRef, useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Image, Platform, Modal } from 'react-native';
import Dialog from '@/components/ui/Dialog';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import { useApp } from '@/contexts/AppContext';
import { calculatePlayerRanking } from '@/utils/ranking';
import { fetchBrazilSeriesATeamsAndBTeams, BrazilianTeamOption } from '@/utils/brazilTeams';
import { maskCPF, maskDateBR, validateDateBR, brToIsoDate, isoToBrDate } from '@/helpers/mask';

type SortMetric =
  | 'none'
  | 'points'
  | 'presence'
  | 'wins'
  | 'draws'
  | 'goals'
  | 'manOfTheMatch'
  | 'yellowCards'
  | 'redCards'
  | 'ownGoals'
  | 'admissionDate';

type CategoryFilter = 'all' | 'novos' | 'veteranos';

type ReportRow = {
  id: string;
  category: 'novos' | 'veteranos';
  favoriteTeamName?: string;
  position?: string;
  fullName: string;
  cpf: string;
  admissionDate: string;
  points: number;
  presence: number;
  wins: number;
  draws: number;
  goals: number;
  manOfTheMatch: number;
  yellowCards: number;
  redCards: number;
  ownGoals: number;
};

type ExportColumnKey =
  | 'fullName'
  | 'category'
  | 'position'
  | 'cpf'
  | 'admissionDate'
  | 'points'
  | 'presence'
  | 'wins'
  | 'draws'
  | 'goals'
  | 'manOfTheMatch'
  | 'yellowCards'
  | 'redCards'
  | 'ownGoals';

type ExportColumnOption = {
  key: ExportColumnKey;
  label: string;
  getValue: (row: ReportRow, index: number) => string;
};

const METRIC_OPTIONS: Array<{ key: SortMetric; label: string }> = [
  { key: 'none', label: 'Nenhum' },
  { key: 'yellowCards', label: 'Cartão amarelo' },
  { key: 'redCards', label: 'Cartão vermelho' },
  { key: 'manOfTheMatch', label: 'Craque do jogo' },
  { key: 'admissionDate', label: 'Data de admissão' },
  { key: 'draws', label: 'Empate' },
  { key: 'ownGoals', label: 'Gol contra' },
  { key: 'goals', label: 'Gols' },
  { key: 'points', label: 'Pontuação' },
  { key: 'presence', label: 'Presença' },
  { key: 'wins', label: 'Vitória' },
];

const POSITION_OPTIONS = ['Goleiro', 'Zagueiro', 'Lateral esquerdo', 'Lateral direito', 'Volante', 'Meio-campo', 'Atacante'];

const EXPORT_COLUMN_OPTIONS: ExportColumnOption[] = [
  { key: 'fullName', label: 'Nome', getValue: (row) => row.fullName },
  { key: 'category', label: 'Categoria', getValue: (row) => (row.category === 'novos' ? '+Novos' : 'Veteranos') },
  { key: 'position', label: 'Posição', getValue: (row) => row.position || '-' },
  { key: 'cpf', label: 'CPF', getValue: (row) => maskCPF(row.cpf) },
  { key: 'admissionDate', label: 'Admissão', getValue: (row) => isoToBrDate(row.admissionDate) || '-' },
  { key: 'points', label: 'Pontuação', getValue: (row) => String(row.points) },
  { key: 'presence', label: 'Presença', getValue: (row) => String(row.presence) },
  { key: 'wins', label: 'Vitória', getValue: (row) => String(row.wins) },
  { key: 'draws', label: 'Empate', getValue: (row) => String(row.draws) },
  { key: 'goals', label: 'Gols', getValue: (row) => String(row.goals) },
  { key: 'manOfTheMatch', label: 'Craque do jogo', getValue: (row) => String(row.manOfTheMatch) },
  { key: 'yellowCards', label: 'Cartão amarelo', getValue: (row) => String(row.yellowCards) },
  { key: 'redCards', label: 'Cartão vermelho', getValue: (row) => String(row.redCards) },
  { key: 'ownGoals', label: 'Gol contra', getValue: (row) => String(row.ownGoals) },
];

export default function ReportsScreen() {
  const { user, players, matches, monthlyPayments, suspensions, settings } = useApp();
  const PAGE_SIZE = 10;
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [sortBy, setSortBy] = useState<SortMetric>('none');
  const [sortAsc, setSortAsc] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [favoriteTeamFilter, setFavoriteTeamFilter] = useState('all');
  const [positionFilter, setPositionFilter] = useState('all');
  const [allTeamOptions, setAllTeamOptions] = useState<BrazilianTeamOption[]>([]);
  const [showTeamOptions, setShowTeamOptions] = useState(false);
  const [showPositionOptions, setShowPositionOptions] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [dateError, setDateError] = useState('');
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [showExportColumnsModal, setShowExportColumnsModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoDialog, setInfoDialog] = useState<{ title: string; message: string } | null>(null);
  const [selectedExportColumns, setSelectedExportColumns] = useState<Record<ExportColumnKey, boolean>>({
    fullName: true,
    category: true,
    position: true,
    cpf: true,
    admissionDate: true,
    points: true,
    presence: true,
    wins: true,
    draws: true,
    goals: true,
    manOfTheMatch: true,
    yellowCards: true,
    redCards: true,
    ownGoals: true,
  });
  const scrollRef = useRef<ScrollView>(null);
  const listStartYRef = useRef(0);

  const startIso = useMemo(() => (startDate.length === 10 && validateDateBR(startDate) ? brToIsoDate(startDate) : undefined), [startDate]);
  const endIso = useMemo(() => (endDate.length === 10 && validateDateBR(endDate) ? brToIsoDate(endDate) : undefined), [endDate]);
  const playerTeamOptions = useMemo(
    () => Array.from(new Set(players.map((p) => p.favoriteTeamName?.trim()).filter((v): v is string => !!v))).sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [players],
  );
  const positionOptions = useMemo(
    () => ['all', ...POSITION_OPTIONS],
    [],
  );
  const selectedTeamOption = useMemo(
    () => allTeamOptions.find((team) => team.name === favoriteTeamFilter),
    [allTeamOptions, favoriteTeamFilter],
  );
  const unidosLogoUri = useMemo(() => Image.resolveAssetSource(require('../assets/images/logo.png')).uri, []);

  React.useEffect(() => {
    let mounted = true;

    const loadTeamOptions = async () => {
      try {
        const teams = await fetchBrazilSeriesATeamsAndBTeams();
        if (!mounted) return;

        const mergedByName = new Map<string, BrazilianTeamOption>(teams.map((t) => [t.name.trim(), t]));
        for (const name of playerTeamOptions) {
          if (!mergedByName.has(name)) mergedByName.set(name, { id: name, name, shortName: name, badgeUrl: '', league: 'serie_a' });
        }
        const leagueOrder: Record<string, number> = { serie_a: 0, serie_b: 1 };
        const sorted = Array.from(mergedByName.values()).sort((a, b) => {
          const leagueDiff = (leagueOrder[a.league] ?? 2) - (leagueOrder[b.league] ?? 2);
          if (leagueDiff !== 0) return leagueDiff;
          return a.name.localeCompare(b.name, 'pt-BR');
        });
        setAllTeamOptions(sorted);
      } catch (_error) {
        if (!mounted) return;
        setAllTeamOptions(playerTeamOptions.map((name) => ({ id: name, name, shortName: name, badgeUrl: '', league: 'serie_a' as const })));
      }
    };

    loadTeamOptions();

    return () => {
      mounted = false;
    };
  }, [playerTeamOptions]);

  const reportRows = useMemo(() => {
    const buildRows = async () => {
      const ranking = await calculatePlayerRanking(
        players,
        matches,
        monthlyPayments,
        [],
        [],
        settings.rankingPoints,
        {},
        suspensions,
        { startDate: startIso, endDate: endIso, resetYearly: false },
      );

      const rows: ReportRow[] = ranking
        .filter((r) => (categoryFilter === 'all' ? true : r.player.category === categoryFilter))
        .filter((r) => {
          const q = searchQuery.trim().toLowerCase();
          if (!q) return true;
          const qDigits = q.replace(/\D+/g, '');
          const nameMatch = r.player.fullName.toLowerCase().includes(q);
          const cpfDigits = r.player.cpf.replace(/\D+/g, '');
          const cpfMatch = qDigits ? cpfDigits.includes(qDigits) : false;
          return nameMatch || cpfMatch;
        })
        .filter((r) => {
          if (favoriteTeamFilter === 'all') return true;
          return (r.player.favoriteTeamName || '').toLowerCase() === favoriteTeamFilter.toLowerCase();
        })
        .filter((r) => {
          if (positionFilter === 'all') return true;
          return (r.player.position || '').toLowerCase() === positionFilter.toLowerCase();
        })
        .map((r) => ({
          id: r.playerId,
          category: r.player.category,
          favoriteTeamName: r.player.favoriteTeamName,
          position: r.player.position,
          fullName: r.player.fullName,
          cpf: r.player.cpf,
          admissionDate: r.player.admissionDate,
          points: r.points,
          presence: r.matches,
          wins: r.wins,
          draws: r.draws,
          goals: r.goals,
          manOfTheMatch: r.manOfTheMatchCount,
          yellowCards: r.yellowCards,
          redCards: r.redCards,
          ownGoals: r.ownGoals,
        }));

      rows.sort((a, b) => {
        if (sortBy === 'none') return 0;
        if (sortBy === 'admissionDate') {
          const da = new Date(a.admissionDate).getTime();
          const db = new Date(b.admissionDate).getTime();
          return sortAsc ? da - db : db - da;
        }
        const va = a[sortBy] as number;
        const vb = b[sortBy] as number;
        return sortAsc ? va - vb : vb - va;
      });

      return rows;
    };

    return buildRows();
  }, [
    players,
    matches,
    monthlyPayments,
    settings.rankingPoints,
    suspensions,
    categoryFilter,
    sortBy,
    sortAsc,
    startIso,
    endIso,
    searchQuery,
    favoriteTeamFilter,
    positionFilter,
  ]);

  const [resolvedRows, setResolvedRows] = useState<ReportRow[]>([]);
  React.useEffect(() => {
    let mounted = true;

    if (startDate && startDate.length === 10 && !validateDateBR(startDate)) {
      setDateError('Data inicial inválida.');
      setResolvedRows([]);
      return;
    }
    if (endDate && endDate.length === 10 && !validateDateBR(endDate)) {
      setDateError('Data final inválida.');
      setResolvedRows([]);
      return;
    }
    if (startIso && endIso && startIso > endIso) {
      setDateError('Data inicial deve ser menor ou igual à data final.');
      setResolvedRows([]);
      return;
    }

    setDateError('');
    reportRows.then((rows) => {
      if (mounted) setResolvedRows(rows);
    });

    return () => {
      mounted = false;
    };
  }, [reportRows, startDate, endDate, startIso, endIso]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [categoryFilter, sortBy, sortAsc, searchQuery, favoriteTeamFilter, positionFilter, startDate, endDate]);

  const totalPages = Math.max(1, Math.ceil(resolvedRows.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedRows = resolvedRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const ascLabel = sortBy === 'admissionDate' ? 'Mais velho pro mais novo' : 'Menor para o maior';
  const descLabel = sortBy === 'admissionDate' ? 'Mais novo pro mais velho' : 'Maior para o menor';

  const changePage = (nextPage: number) => {
    setCurrentPage(nextPage);
    scrollRef.current?.scrollTo({ y: Math.max(0, listStartYRef.current - 8), animated: true });
  };

  const toggleCard = (playerId: string) => {
    setExpandedCards((prev) => ({ ...prev, [playerId]: !prev[playerId] }));
  };

  const toggleExportColumn = (key: ExportColumnKey) => {
    setSelectedExportColumns((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const escapeHtml = (value: string) =>
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const handleExportPdf = async () => {
    if (resolvedRows.length === 0) {
      setInfoDialog({ title: 'Exportar PDF', message: 'Não há resultados para exportar.' });
      return;
    }

    setShowExportColumnsModal(true);
  };

  const handleConfirmExportPdf = async () => {
    const activeColumns = EXPORT_COLUMN_OPTIONS.filter((column) => selectedExportColumns[column.key]);
    if (activeColumns.length === 0) {
      setInfoDialog({ title: 'Exportar PDF', message: 'Selecione ao menos uma coluna para exportar.' });
      return;
    }

    try {
      const badgeUrl = selectedTeamOption?.badgeUrl || unidosLogoUri;
      const generatedAt = new Date().toLocaleString('pt-BR');

      const rowsHtml = resolvedRows
        .map(
          (row, index) => `
            <tr>
              <td>${index + 1}</td>
              ${activeColumns.map((column) => `<td>${escapeHtml(column.getValue(row, index))}</td>`).join('')}
            </tr>
          `,
        )
        .join('');

      const headerColumnsHtml = `<th>#</th>${activeColumns.map((column) => `<th>${escapeHtml(column.label)}</th>`).join('')}`;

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
              table { width: 100%; border-collapse: collapse; font-size: 11px; }
              th, td { border: 1px solid #e5e7eb; padding: 6px 7px; text-align: left; }
              th { background: #f3f4f6; font-weight: 700; }
              tr:nth-child(even) td { background: #fafafa; }
            </style>
          </head>
          <body>
            <div class="header">
              <div>
                <p class="title">Relatório de Jogadores</p>
                <p class="subtitle">Gerado em ${escapeHtml(generatedAt)}</p>
              </div>
              <div class="team">
                ${badgeUrl ? `<img class="badge" src="${escapeHtml(badgeUrl)}" />` : ''}
              </div>
            </div>
            <p class="meta">Resultados: ${resolvedRows.length} | Categoria: ${escapeHtml(categoryFilter === 'all' ? 'Todas' : categoryFilter === 'novos' ? '+Novos' : 'Veteranos')} | Posição: ${escapeHtml(positionFilter === 'all' ? 'Todas' : positionFilter)}</p>
            <table>
              <thead>
                <tr>
                  ${headerColumnsHtml}
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </body>
        </html>
      `;

      if (Platform.OS === 'web') {
        await Print.printAsync({ html });
        setShowExportColumnsModal(false);
        return;
      }

      const result = await Print.printToFileAsync({ html, base64: false });
      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        setInfoDialog({ title: 'PDF gerado', message: `Arquivo salvo em: ${result.uri}` });
        setShowExportColumnsModal(false);
        return;
      }

      await Sharing.shareAsync(result.uri, {
        UTI: 'com.adobe.pdf',
        mimeType: 'application/pdf',
      });
      setShowExportColumnsModal(false);
    } catch (_error) {
      setErrorMessage('Não foi possível exportar o PDF do relatório.');
    }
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
            <Text style={{ fontSize: 20, fontWeight: 'bold', color: Colors.text }}>Relatório de jogadores</Text>
          </View>
          <View style={{ flex: 1, padding: 16 }}>
            <Card>
              <Text style={{ color: Colors.textSecondary }}>Acesso restrito a administradores.</Text>
            </Card>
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
          <Text style={{ fontSize: 20, fontWeight: 'bold', color: Colors.text }}>Relatório de jogadores</Text>
        </View>

        <ScrollView ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
          <Card style={{ marginBottom: 12 }}>
            <Text style={{ fontSize: 13, color: Colors.textSecondary, marginBottom: 8 }}>Categoria</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
              {(['all', 'novos', 'veteranos'] as const).map((key) => {
                const active = categoryFilter === key;
                const label = key === 'all' ? 'Todas' : key === 'novos' ? '+Novos' : 'Veteranos';
                return (
                  <TouchableOpacity
                    key={key}
                    onPress={() => setCategoryFilter(key)}
                    style={{
                      paddingVertical: 8,
                      paddingHorizontal: 12,
                      borderRadius: 8,
                      backgroundColor: active ? Colors.primary : Colors.background,
                      borderWidth: active ? 0 : 1,
                      borderColor: Colors.border,
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '600', color: active ? Colors.background : Colors.text }}>{label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Input
              label="Buscar jogador"
              placeholder="Digite nome ou CPF"
              value={searchQuery}
              onChangeText={setSearchQuery}
              leftIcon="search-outline"
              rightIcon={searchQuery ? 'close-circle' : undefined}
              onRightIconPress={() => setSearchQuery('')}
            />

            <Input
              label="Data inicial"
              placeholder="dd/mm/aaaa"
              keyboardType="numeric"
              value={startDate}
              onChangeText={(t) => setStartDate(maskDateBR(t))}
              maxLength={10}
            />
            <Input
              label="Data final"
              placeholder="dd/mm/aaaa"
              keyboardType="numeric"
              value={endDate}
              onChangeText={(t) => setEndDate(maskDateBR(t))}
              maxLength={10}
            />
            {dateError ? <Text style={{ color: Colors.error, fontSize: 12 }}>{dateError}</Text> : null}

            <Text style={{ fontSize: 13, color: Colors.textSecondary, marginBottom: 8 }}>Posição</Text>
            <TouchableOpacity
              onPress={() => {
                setShowPositionOptions((prev) => !prev);
                setShowTeamOptions(false);
              }}
              style={{
                minHeight: 48,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: Colors.border,
                backgroundColor: Colors.surface,
                paddingHorizontal: 14,
                paddingVertical: 12,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
              }}
            >
              <Text style={{ color: Colors.text, fontSize: 15 }}>{positionFilter === 'all' ? 'Todas as posições' : positionFilter}</Text>
              <Ionicons name={showPositionOptions ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
            {showPositionOptions && (
              <View style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: 10, marginBottom: 12, overflow: 'hidden' }}>
                {positionOptions.map((option) => {
                  const isSelected = positionFilter === option;
                  const label = option === 'all' ? 'Todas as posições' : option;
                  return (
                    <TouchableOpacity
                      key={option}
                      onPress={() => {
                        setPositionFilter(option);
                        setShowPositionOptions(false);
                      }}
                      style={{
                        paddingVertical: 10,
                        paddingHorizontal: 12,
                        backgroundColor: isSelected ? `${Colors.primary}20` : Colors.surface,
                        borderTopWidth: option === positionOptions[0] ? 0 : 1,
                        borderTopColor: Colors.border,
                      }}
                    >
                      <Text style={{ color: isSelected ? Colors.primary : Colors.text, fontSize: 13, fontWeight: isSelected ? '700' : '500' }}>
                        {label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <Text style={{ fontSize: 13, color: Colors.textSecondary, marginBottom: 8 }}>Time do coração</Text>
            <TouchableOpacity
              onPress={() => {
                setShowTeamOptions((prev) => !prev);
                setShowPositionOptions(false);
              }}
              style={{
                minHeight: 48,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: Colors.border,
                backgroundColor: Colors.surface,
                paddingHorizontal: 14,
                paddingVertical: 12,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 8,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                {favoriteTeamFilter !== 'all' && allTeamOptions.find((t) => t.name === favoriteTeamFilter)?.badgeUrl ? (
                  <Image
                    source={{ uri: allTeamOptions.find((t) => t.name === favoriteTeamFilter)!.badgeUrl }}
                    style={{ width: 22, height: 22, resizeMode: 'contain', marginRight: 8 }}
                  />
                ) : null}
                <Text style={{ color: Colors.text, fontSize: 15 }}>
                  {favoriteTeamFilter === 'all' ? 'Todos os times' : favoriteTeamFilter}
                </Text>
              </View>
              <Ionicons name={showTeamOptions ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
            {showTeamOptions && (
              <View style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: 10, marginBottom: 12, overflow: 'hidden' }}>
                {/* Opção "Todos" ocupa largura total */}
                <TouchableOpacity
                  onPress={() => { setFavoriteTeamFilter('all'); setShowTeamOptions(false); }}
                  style={{
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    backgroundColor: favoriteTeamFilter === 'all' ? `${Colors.primary}20` : Colors.surface,
                  }}
                >
                  <Text style={{ color: favoriteTeamFilter === 'all' ? Colors.primary : Colors.text, fontSize: 13, fontWeight: favoriteTeamFilter === 'all' ? '700' : '500', textAlign: 'center' }}>
                    Todos os times
                  </Text>
                </TouchableOpacity>
                {/* Grid 2x2 com escudos agrupados por série */}
                {(['serie_a', 'serie_b'] as const).map((league) => {
                  const leagueTeams = allTeamOptions.filter((t) => t.league === league);
                  if (leagueTeams.length === 0) return null;
                  return (
                    <View key={league}>
                      <View style={{ paddingVertical: 6, paddingHorizontal: 12, backgroundColor: Colors.background, borderTopWidth: 1, borderTopColor: Colors.border }}>
                        <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                          {league === 'serie_a' ? 'Série A' : 'Série B'}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                        {leagueTeams.map((team) => {
                          const isSelected = favoriteTeamFilter === team.name;
                          return (
                            <TouchableOpacity
                              key={team.id}
                              onPress={() => { setFavoriteTeamFilter(team.name); setShowTeamOptions(false); }}
                              style={{
                                width: '50%',
                                paddingVertical: 10,
                                paddingHorizontal: 8,
                                backgroundColor: isSelected ? `${Colors.primary}20` : Colors.surface,
                                borderWidth: 0.5,
                                borderColor: Colors.border,
                                alignItems: 'center',
                                flexDirection: 'row',
                                gap: 6,
                              }}
                            >
                              {team.badgeUrl ? (
                                <Image source={{ uri: team.badgeUrl }} style={{ width: 24, height: 24, resizeMode: 'contain' }} />
                              ) : (
                                <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: Colors.border }} />
                              )}
                              <Text style={{ color: isSelected ? Colors.primary : Colors.text, fontSize: 11, fontWeight: isSelected ? '700' : '400', flex: 1 }} numberOfLines={2}>
                                {team.name}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            <Text style={{ fontSize: 13, color: Colors.textSecondary, marginBottom: 8, marginTop: 6 }}>Ordenar por</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {METRIC_OPTIONS.map((opt) => {
                const active = sortBy === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => {
                      setSortBy(opt.key);
                      if (opt.key === 'admissionDate') {
                        setSortAsc(true);
                      } else if (opt.key !== 'none') {
                        setSortAsc(false);
                      }
                    }}
                    style={{
                      paddingVertical: 7,
                      paddingHorizontal: 10,
                      borderRadius: 8,
                      backgroundColor: active ? Colors.primary : Colors.background,
                      borderWidth: active ? 0 : 1,
                      borderColor: Colors.border,
                    }}
                  >
                    <Text style={{ fontSize: 12, color: active ? Colors.background : Colors.text }}>{opt.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={{ fontSize: 13, color: Colors.textSecondary, marginTop: 12, marginBottom: 8 }}>Direção</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                onPress={() => setSortAsc(true)}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  paddingHorizontal: 10,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: sortAsc ? Colors.primary : Colors.border,
                  backgroundColor: sortAsc ? `${Colors.primary}20` : Colors.background,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="arrow-up" size={14} color={sortAsc ? Colors.primary : Colors.textSecondary} style={{ marginRight: 6 }} />
                <Text style={{ fontSize: 12, fontWeight: sortAsc ? '700' : '500', color: sortAsc ? Colors.primary : Colors.textSecondary }}>
                  {ascLabel}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setSortAsc(false)}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  paddingHorizontal: 10,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: !sortAsc ? Colors.primary : Colors.border,
                  backgroundColor: !sortAsc ? `${Colors.primary}20` : Colors.background,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="arrow-down" size={14} color={!sortAsc ? Colors.primary : Colors.textSecondary} style={{ marginRight: 6 }} />
                <Text style={{ fontSize: 12, fontWeight: !sortAsc ? '700' : '500', color: !sortAsc ? Colors.primary : Colors.textSecondary }}>
                  {descLabel}
                </Text>
              </TouchableOpacity>
            </View>
          </Card>

          <View style={{ marginBottom: 8, paddingHorizontal: 4, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: Colors.textSecondary, fontSize: 12 }}>
              {resolvedRows.length} {resolvedRows.length === 1 ? 'resultado encontrado' : 'resultados encontrados'}
            </Text>
            <TouchableOpacity
              onPress={handleExportPdf}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: Colors.surface,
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

          <View onLayout={(e) => { listStartYRef.current = e.nativeEvent.layout.y; }}>
            {resolvedRows.length === 0 ? (
              <Card>
                <Text style={{ color: Colors.textSecondary }}>Nenhum jogador encontrado com os filtros atuais.</Text>
              </Card>
            ) : (
              pagedRows.map((row) => (
                <Card key={row.id} style={{ marginBottom: 10 }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.text }}>{row.fullName}</Text>

                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4, marginTop: 8, marginBottom: 8 }}>
                    <View style={{ width: '50%', paddingHorizontal: 4, marginBottom: 8 }}>
                      <Text style={{ color: Colors.textSecondary, fontSize: 11, marginBottom: 2 }}>Categoria</Text>
                      <Text style={{ color: Colors.text, fontSize: 12 }}>{row.category === 'novos' ? '+Novos' : 'Veteranos'}</Text>
                    </View>
                    <View style={{ width: '50%', paddingHorizontal: 4, marginBottom: 8 }}>
                      <Text style={{ color: Colors.textSecondary, fontSize: 11, marginBottom: 2 }}>Posição</Text>
                      <Text style={{ color: Colors.text, fontSize: 12 }}>{row.position || 'Sem posição'}</Text>
                    </View>
                    <View style={{ width: '50%', paddingHorizontal: 4 }}>
                      <Text style={{ color: Colors.textSecondary, fontSize: 11, marginBottom: 2 }}>CPF</Text>
                      <Text style={{ color: Colors.text, fontSize: 12 }}>{maskCPF(row.cpf)}</Text>
                    </View>
                    <View style={{ width: '50%', paddingHorizontal: 4 }}>
                      <Text style={{ color: Colors.textSecondary, fontSize: 11, marginBottom: 2 }}>Admissão</Text>
                      <Text style={{ color: Colors.text, fontSize: 12 }}>{isoToBrDate(row.admissionDate) || '—'}</Text>
                    </View>
                  </View>

                  <Text style={{ color: Colors.text, fontSize: 12, marginBottom: 2 }}>Time do coração: {row.favoriteTeamName || '—'}</Text>

                  <TouchableOpacity
                    onPress={() => toggleCard(row.id)}
                    style={{
                      marginTop: 10,
                      borderTopWidth: 1,
                      borderTopColor: Colors.border,
                      paddingTop: 10,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                    }}
                  >
                    <Ionicons name={expandedCards[row.id] ? 'chevron-up' : 'chevron-down'} size={16} color={Colors.textSecondary} />
                  </TouchableOpacity>

                  {expandedCards[row.id] && (
                    <View style={{ marginTop: 8 }}>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 }}>
                        <View style={{ width: '50%', paddingHorizontal: 4, marginBottom: 4 }}>
                          <Text style={{ color: Colors.text, fontSize: 12 }}>Pontuação: {row.points}</Text>
                        </View>
                        <View style={{ width: '50%', paddingHorizontal: 4, marginBottom: 4 }}>
                          <Text style={{ color: Colors.text, fontSize: 12 }}>Presença: {row.presence}</Text>
                        </View>
                        <View style={{ width: '50%', paddingHorizontal: 4, marginBottom: 4 }}>
                          <Text style={{ color: Colors.text, fontSize: 12 }}>Vitória: {row.wins}</Text>
                        </View>
                        <View style={{ width: '50%', paddingHorizontal: 4, marginBottom: 4 }}>
                          <Text style={{ color: Colors.text, fontSize: 12 }}>Empate: {row.draws}</Text>
                        </View>
                        <View style={{ width: '50%', paddingHorizontal: 4, marginBottom: 4 }}>
                          <Text style={{ color: Colors.text, fontSize: 12 }}>Gols: {row.goals}</Text>
                        </View>
                        <View style={{ width: '50%', paddingHorizontal: 4, marginBottom: 4 }}>
                          <Text style={{ color: Colors.text, fontSize: 12 }}>Craque do jogo: {row.manOfTheMatch}</Text>
                        </View>
                        <View style={{ width: '50%', paddingHorizontal: 4, marginBottom: 4 }}>
                          <Text style={{ color: Colors.text, fontSize: 12 }}>Cartão amarelo: {row.yellowCards}</Text>
                        </View>
                        <View style={{ width: '50%', paddingHorizontal: 4, marginBottom: 4 }}>
                          <Text style={{ color: Colors.text, fontSize: 12 }}>Cartão vermelho: {row.redCards}</Text>
                        </View>
                        <View style={{ width: '50%', paddingHorizontal: 4, marginBottom: 4 }}>
                          <Text style={{ color: Colors.text, fontSize: 12 }}>Gol contra: {row.ownGoals}</Text>
                        </View>
                      </View>
                    </View>
                  )}
                </Card>
              ))
            )}
          </View>

          {resolvedRows.length > PAGE_SIZE && (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, marginTop: 8, marginBottom: 8 }}>
              <Text style={{ color: Colors.textSecondary, fontSize: 12 }}>
                Exibindo {pagedRows.length} {pagedRows.length === 1 ? 'resultado' : 'resultados'} nesta página
              </Text>
              <TouchableOpacity
                onPress={() => changePage(Math.max(1, safePage - 1))}
                disabled={safePage === 1}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: safePage === 1 ? Colors.surface : Colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="chevron-back" size={18} color={safePage === 1 ? Colors.textSecondary : Colors.background} />
              </TouchableOpacity>
              <Text style={{ color: Colors.text, fontSize: 13, fontWeight: '600' }}>
                {safePage} / {totalPages}
              </Text>
              <TouchableOpacity
                onPress={() => changePage(Math.min(totalPages, safePage + 1))}
                disabled={safePage === totalPages}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: safePage === totalPages ? Colors.surface : Colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="chevron-forward" size={18} color={safePage === totalPages ? Colors.textSecondary : Colors.background} />
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>

        <Modal
          visible={showExportColumnsModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowExportColumnsModal(false)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(0,0,0,0.45)',
              padding: 16,
              justifyContent: 'center',
            }}
          >
            <View
              style={{
                backgroundColor: Colors.surface,
                borderRadius: 14,
                padding: 16,
                maxHeight: '80%',
                borderWidth: 1,
                borderColor: Colors.border,
              }}
            >
              <Text style={{ color: Colors.text, fontSize: 16, fontWeight: '700', marginBottom: 4 }}>Exportar PDF</Text>
              <Text style={{ color: Colors.textSecondary, fontSize: 12, marginBottom: 12 }}>Escolha as colunas que devem aparecer.</Text>

              <ScrollView style={{ maxHeight: 300 }}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 }}>
                  {EXPORT_COLUMN_OPTIONS.map((column) => {
                    const selected = selectedExportColumns[column.key];
                    return (
                      <TouchableOpacity
                        key={column.key}
                        onPress={() => toggleExportColumn(column.key)}
                        style={{
                          width: '50%',
                          paddingHorizontal: 4,
                          marginBottom: 8,
                        }}
                      >
                        <View
                          style={{
                            borderRadius: 9,
                            borderWidth: 1,
                            borderColor: selected ? Colors.primary : Colors.border,
                            backgroundColor: selected ? `${Colors.primary}20` : Colors.background,
                            paddingVertical: 8,
                            paddingHorizontal: 10,
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <Text style={{ color: selected ? Colors.primary : Colors.text, fontSize: 12, fontWeight: selected ? '700' : '500' }}>
                            {column.label}
                          </Text>
                          <Ionicons
                            name={selected ? 'checkbox-outline' : 'square-outline'}
                            size={16}
                            color={selected ? Colors.primary : Colors.textSecondary}
                          />
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>

              <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                <TouchableOpacity
                  onPress={() => setShowExportColumnsModal(false)}
                  style={{
                    flex: 1,
                    paddingVertical: 11,
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: Colors.border,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: Colors.textSecondary, fontWeight: '600' }}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleConfirmExportPdf}
                  style={{
                    flex: 1,
                    paddingVertical: 11,
                    borderRadius: 10,
                    backgroundColor: Colors.primary,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: Colors.background, fontWeight: '700' }}>Gerar PDF</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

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
