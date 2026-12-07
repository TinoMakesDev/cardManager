// Console worker: runs user JS in a sandboxed Function with a small Card API.
// Communication protocol:
//   in:  { code, cards, types }
//   out: { ok, logs, error?, updated:[], created:[], result? }

self.onmessage = async (event) => {
  const { code, cards, types } = event.data || {};
  const logs = [];
  const updatedMap = new Map();
  const created = [];
  const deleted = [];
  const counters = {};

  for (const type of types || []) counters[type.id] = type.nextId || 1;

  const api = {
    get_cards: () => cards,
    get_types: () => types || [],
    get_cards_by_type: (typeId) => cards.filter((c) => c.cardTypeId === typeId),
    get_properties: (typeId) => {
      const type = (types || []).find((t) => t.id === typeId);
      return type ? type.propertyGroups.filter((g) => !g.archived) : [];
    },
    get_card: (id) => cards.find((c) => c.id === id) || null,
    get_card_type: (typeId) => (types || []).find((t) => t.id === typeId) || { id: typeId, propertyGroups: [], fields: [], kanbanStages: [] },
    describe: (card) => {
      if (!card) return '';
      const type = (types || []).find((t) => t.id === card.cardTypeId);
      const parts = [];
      for (const group of (type && type.propertyGroups) || []) {
        if (group.archived) continue;
        const values = (card.values && card.values[group.id]) || [];
        if (!values.length) continue;
        if (group.parameter === 'related' || group.parameter === 'tree') {
          parts.push(`${group.label}: ${values.join(', ')}`);
        } else {
          const labels = values.map((id) => ((group.options || []).find((o) => o.id === id) || {}).label || id);
          parts.push(`${group.label}: ${labels.join(', ')}`);
        }
      }
      return parts.join(' · ');
    },
    bulk_update: (ids, patch) => {
      let changed = 0;
      for (const id of ids || []) {
        const card = cards.find((c) => c.id === id);
        if (!card) continue;
        Object.assign(card, patch || {}, { updatedAt: Date.now() });
        updatedMap.set(id, card);
        changed += 1;
      }
      return changed;
    },
    update_card: (id, patch) => {
      const card = cards.find((c) => c.id === id);
      if (!card) return false;
      Object.assign(card, patch || {}, { updatedAt: Date.now() });
      updatedMap.set(id, card);
      return true;
    },
    delete_card: (id) => {
      const index = cards.findIndex((c) => c.id === id);
      if (index < 0) return false;
      cards.splice(index, 1);
      deleted.push(id);
      return true;
    },
    create_card: (typeId, title) => {
      const type = (types || []).find((t) => t.id === typeId);
      if (!type) return null;
      const n = counters[typeId] || type.nextId || 1;
      counters[typeId] = n + 1;
      const card = {
        id: `${type.idPrefix}${n}`,
        cardTypeId: type.id,
        title: title || '',
        kanban: (type.kanbanStages && type.kanbanStages[0] && type.kanbanStages[0].id) || '',
        fields: {},
        values: {},
        createdAt: Date.now(),
        updatedAt: Date.now(),
        isTemplate: false,
      };
      for (const field of type.fields || []) if (!field.archived) card.fields[field.id] = '';
      for (const group of type.propertyGroups || []) if (!group.archived) card.values[group.id] = [];
      cards.push(card);
      created.push(card);
      return card;
    },
    export_custom: (subset, format) => {
      const list = Array.isArray(subset) ? subset : cards;
      if (format === 'json') return JSON.stringify(list, null, 2);
      if (format === 'csv') {
        const header = ['id', 'title', 'kanban'];
        const rows = list.map((c) => [c.id, c.title, c.kanban].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));
        return [header.join(','), ...rows].join('\n');
      }
      return list.map((c) => `# ${c.id} ${c.title}`).join('\n\n');
    },
    log: (...args) => logs.push(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ')),
  };

  try {
    // eslint-disable-next-line no-new-func
    const fn = new Function('api', `"use strict";\n${code}\n`);
    const result = await fn(api);
    self.postMessage({
      ok: true,
      logs,
      result: result === undefined ? null : result,
      updated: [...updatedMap.values()],
      created,
      deleted,
      counters,
    });
  } catch (error) {
    self.postMessage({
      ok: false,
      logs,
      error: (error && (error.stack || error.message)) || String(error),
    });
  }
};
