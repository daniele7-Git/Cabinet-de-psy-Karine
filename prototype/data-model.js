(function (root) {
  const weekdays = {
    L: 'Lun',
    'L.': 'Lun',
    Lun: 'Lun',
    Ma: 'Mar',
    Mar: 'Mar',
    Me: 'Mer',
    Mer: 'Mer',
    J: 'Jeu',
    Jeu: 'Jeu',
    V: 'Ven',
    Ven: 'Ven',
    S: 'Sam',
    Sam: 'Sam',
    'Zone C': 'ZoneC',
    ZoneC: 'ZoneC'
  };
  const months = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

  function normalizeWeekdays(values) {
    return [...new Set((values || []).map(value => weekdays[value]).filter(Boolean))];
  }

  function dateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  function rowsForDate(rows, date) {
    return rows.filter(row => row.date === date);
  }

  function agendaTimes() {
    const times = [];
    for (let minutes = 7 * 60; minutes < 22 * 60; minutes += 20) {
      times.push(`${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`);
    }
    return times;
  }

  function periodRange(period, referenceDate) {
    const date = new Date(referenceDate);
    date.setHours(12, 0, 0, 0);
    let start;
    let end;

    if (period === 'Semaine dernière') {
      start = new Date(date);
      start.setDate(date.getDate() - ((date.getDay() + 6) % 7) - 7);
      end = new Date(start);
      end.setDate(start.getDate() + 6);
    } else if (period === 'Mois en cours') {
      start = new Date(date.getFullYear(), date.getMonth(), 1, 12);
      end = new Date(date.getFullYear(), date.getMonth() + 1, 0, 12);
    } else {
      const monthMatch = months.findIndex(month => period.startsWith(`${month} `));
      if (monthMatch !== -1) {
        const year = Number(period.slice(months[monthMatch].length + 1));
        if (Number.isInteger(year)) {
          start = new Date(year, monthMatch, 1, 12);
          end = new Date(year, monthMatch + 1, 0, 12);
        }
      }
      if (!start) {
        start = new Date(date);
        start.setDate(date.getDate() - ((date.getDay() + 6) % 7));
        end = new Date(start);
        end.setDate(start.getDate() + 6);
      }
    }

    return { start: dateKey(start), end: dateKey(end) };
  }

  function filterRowsByRange(rows, range, includePaymentDate = false) {
    return rows.filter(row => {
      const activityDate = includePaymentDate && row.paid ? (row.paidAt || row.date) : row.date;
      return activityDate >= range.start && activityDate <= range.end;
    });
  }

  function applyConsultationStatus(row, kind, value, checked) {
    if (kind === 'place') {
      if (value === 'cabinet' || value === 'remote') {
        row.place = checked ? value : undefined;
        if (checked) {
          row.absent = false;
          row.sms = false;
        }
      } else if (value === 'absent') {
        row.absent = checked;
        if (checked) {
          row.place = undefined;
          row.sms = false;
          row.paid = false;
          delete row.paidAt;
        }
      } else if (value === 'sms') {
        row.sms = checked;
        if (checked) {
          row.place = undefined;
          row.absent = false;
          row.paid = false;
          delete row.paidAt;
        }
      }
    } else if (kind === 'payment') {
      if (value === 'paid') {
        row.paid = checked;
        if (checked) {
          row.debt = 0;
          row.supplement = false;
          row.paidAt = row.date;
        } else {
          delete row.paidAt;
        }
      } else if (value === 'due') {
        row.supplement = checked;
        row.paid = false;
        delete row.paidAt;
        row.debt = checked ? Math.max(Number(row.debt) || 0, 1) : 0;
      }
    }
  }

  function summarizeConsultations(rows, tariffFor) {
    const settled = rows.filter(row => row.paid === true);
    const outstanding = rows.filter(row => row.supplement === true || Number(row.debt) > 0);
    const settledTotal = settled.reduce((sum, row) => sum + tariffFor(row), 0);
    const supplementTotal = outstanding.reduce((sum, row) => {
      const count = Math.max(Number(row.debt) || 0, row.supplement ? 1 : 0);
      return sum + tariffFor(row) * count;
    }, 0);
    const dueCount = outstanding.reduce((sum, row) => sum + Math.max(Number(row.debt) || 0, row.supplement ? 1 : 0), 0);
    const honored = rows.filter(row => row.place === 'cabinet' || row.place === 'remote');

    return {
      settledTotal,
      settledCount: settled.length,
      average: settled.length ? settledTotal / settled.length : 0,
      netTotal: settledTotal * 0.37,
      supplementTotal,
      dueCount,
      cancelledCount: rows.filter(row => row.absent === true || row.sms === true).length,
      honoredCount: honored.length,
      remoteCount: honored.filter(row => row.place === 'remote').length,
      totalCount: rows.length
    };
  }

  const api = { agendaTimes, applyConsultationStatus, filterRowsByRange, normalizeWeekdays, periodRange, rowsForDate, summarizeConsultations };
  root.CabinetModel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
