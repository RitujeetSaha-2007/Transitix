(function (root) {
  'use strict';

  const WEATHER = {
    city: 'Kolkata',
    condition: 'Light Monsoon Showers',
    temperatureC: 29,
    feelsLikeC: 33,
    humidityPercent: 84,
    note: 'Passing showers expected along central corridor',
    sample: true
  };

  const PLACES = {
    howrah: { id: 'howrah', name: 'Howrah Junction', short: 'Howrah Junction', area: 'Howrah West Bank', map: { x: 250, y: 208 }, labelDy: -16 },
    sealdah: { id: 'sealdah', name: 'Sealdah Station', short: 'Sealdah', area: 'Central Kolkata', map: { x: 392, y: 206 }, labelDy: -16 },
    esplanade: { id: 'esplanade', name: 'Esplanade (Dharmatala)', short: 'Esplanade', area: 'Central Kolkata', map: { x: 368, y: 237 }, labelDy: 26 },
    'park-street': { id: 'park-street', name: 'Park Street', short: 'Park Street', area: 'Central Kolkata', map: { x: 384, y: 338 }, labelDy: 27 },
    saltlake: { id: 'saltlake', name: 'Salt Lake Sector V', short: 'Salt Lake Sector V', area: 'Bidhannagar', map: { x: 620, y: 128 }, labelDy: -16 },
    airport: { id: 'airport', name: 'Dum Dum Airport (NSCBI)', short: 'Airport', area: 'Dum Dum', map: { x: 462, y: 86 }, labelDy: -16 },
    ballygunge: { id: 'ballygunge', name: 'Ballygunge / Gariahat', short: 'Ballygunge', area: 'South Kolkata', map: { x: 430, y: 392 }, labelDy: 24 },
    newtown: { id: 'newtown', name: 'New Town (Biswa Bangla Gate)', short: 'New Town', area: 'Rajarhat', map: { x: 690, y: 110 }, labelDy: -16 },
    dakshineswar: { id: 'dakshineswar', name: 'Dakshineswar', short: 'Dakshineswar', area: 'North Kolkata', map: { x: 320, y: 68 }, labelDy: -16 },
    jadavpur: { id: 'jadavpur', name: 'Jadavpur 8B Bus Stand', short: 'Jadavpur 8B', area: 'South Kolkata', map: { x: 446, y: 452 }, labelDy: 24 }
  };

  const PLACE_ORDER = ['howrah', 'park-street', 'sealdah', 'saltlake', 'esplanade', 'ballygunge', 'newtown', 'airport', 'dakshineswar', 'jadavpur'];

  /* ---------- Blueprint helpers ---------- */

  function leg(mode, label, from, to, min, cost, fromDetail, toDetail, fwd, rev, extra) {
    const more = extra || {};
    return {
      mode: mode,
      label: label,
      from: from,
      to: to,
      min: min,
      cost: cost,
      fromDetail: fromDetail,
      toDetail: toDetail,
      fwd: fwd,
      rev: rev,
      line: more.line || '',
      short: more.short || label
    };
  }

  function oleg(mode, label, min, cost, short) {
    return { mode: mode, label: label, min: min, cost: cost, short: short || label };
  }

  function opt(name, rating, tone, tags, legs, note, noteType, extra) {
    const more = extra || {};
    return {
      name: name,
      rating: rating,
      tone: tone,
      tags: tags,
      legs: legs,
      note: note,
      noteType: noteType || 'warning',
      revNote: more.revNote || ''
    };
  }

  function alert(type, location, message, severity, impact, revImpact) {
    return {
      type: type,
      location: location,
      message: message,
      severity: severity,
      impact: impact,
      revImpact: revImpact || ''
    };
  }

  /* ---------- Corridor builder ---------- */

  function sum(legs, key) {
    return legs.reduce(function (total, item) { return total + Number(item[key] || 0); }, 0);
  }

  function costText(legs) {
    const trimmed = legs.slice();
    while (trimmed.length > 1 && trimmed[trimmed.length - 1].cost === 0) trimmed.pop();
    return trimmed.map(function (item) {
      return (item.short || item.label || item.modeLabel) + ' ₹' + item.cost;
    }).join(' + ');
  }

  function capitalize(value) {
    const text = String(value || '');
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
  }

  function alertTitle(type) {
    const titles = {
      waterlogging: 'Sample waterlogging alert',
      potholes: 'Sample pothole alert',
      congestion: 'Sample congestion alert',
      diversion: 'Sample diversion alert'
    };
    return titles[type] || ('Sample ' + type + ' alert');
  }

  function stopsText(legs) {
    if (!legs.length) return '';
    const stops = [legs[0].from];
    legs.forEach(function (item, index) {
      if (index < legs.length - 1 && item.transferAfter) {
        stops.push(item.to + ' (change)');
      } else {
        stops.push(item.to);
      }
    });
    return stops.join(' → ');
  }

  function smoothPath(points) {
    if (!points.length) return '';
    if (points.length === 1) return 'M ' + points[0][0] + ' ' + points[0][1];
    let d = 'M ' + points[0][0] + ' ' + points[0][1];
    for (let i = 0; i < points.length - 1; i += 1) {
      const p0 = points[i - 1] || points[i];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[i + 2] || p2;
      const c1x = Math.round(p1[0] + (p2[0] - p0[0]) / 6);
      const c1y = Math.round(p1[1] + (p2[1] - p0[1]) / 6);
      const c2x = Math.round(p2[0] - (p3[0] - p1[0]) / 6);
      const c2y = Math.round(p2[1] - (p3[1] - p1[1]) / 6);
      d += ' C ' + c1x + ' ' + c1y + ' ' + c2x + ' ' + c2y + ' ' + p2[0] + ' ' + p2[1];
    }
    return d;
  }

  function buildLegs(fromId, toId, blueprint, corridorId) {
    const reverse = blueprint.pair[0] !== fromId;
    const ordered = reverse ? blueprint.legs.slice().reverse() : blueprint.legs.slice();

    const legs = ordered.map(function (item, index) {
      return {
        id: corridorId + '-leg-' + (index + 1),
        mode: item.mode,
        modeLabel: item.label,
        line: item.line || '',
        from: reverse ? item.to : item.from,
        to: reverse ? item.from : item.to,
        fromDetail: reverse ? item.toDetail : item.fromDetail,
        toDetail: reverse ? item.fromDetail : item.toDetail,
        durationMinutes: item.min,
        costInr: item.cost,
        instruction: (reverse ? item.rev : item.fwd) || item.fwd,
        transferAfter: ''
      };
    });

    for (let i = 0; i < legs.length - 1; i += 1) {
      const current = legs[i];
      const next = legs[i + 1];
      if (current.mode !== 'walk' && next.mode !== 'walk') {
        current.transferAfter = 'Change at ' + current.to + ' — follow signs for ' + (next.line || next.modeLabel) + '.';
      }
    }

    const costLegs = ordered.map(function (item) {
      return { short: item.short || item.label, cost: item.cost };
    });

    return { legs: legs, reverse: reverse, costText: costText(costLegs) };
  }

  function buildMap(fromId, toId, blueprint) {
    const fromPlace = PLACES[fromId];
    const toPlace = PLACES[toId];
    const spec = blueprint.map || {};
    const reverse = blueprint.pair[0] !== fromId;
    const startDy = reverse
      ? (spec.reverseStartDy != null ? spec.reverseStartDy : fromPlace.labelDy)
      : (spec.startDy != null ? spec.startDy : fromPlace.labelDy);
    const endDy = reverse
      ? (spec.reverseEndDy != null ? spec.reverseEndDy : toPlace.labelDy)
      : (spec.endDy != null ? spec.endDy : toPlace.labelDy);

    const vias = spec.via || [];
    const markers = [{
      x: fromPlace.map.x,
      y: fromPlace.map.y,
      type: 'start',
      label: fromPlace.short,
      labelDy: startDy
    }];

    vias.forEach(function (via) {
      const marker = {
        x: via.x,
        y: via.y,
        type: 'via',
        label: via.label,
        labelDy: (reverse && via.revDy != null) ? via.revDy : via.labelDy
      };
      if (via.labelDx != null) marker.labelDx = via.labelDx;
      markers.push(marker);
    });

    markers.push({
      x: toPlace.map.x,
      y: toPlace.map.y,
      type: 'end',
      label: toPlace.short,
      labelDy: endDy
    });

    const points = [[fromPlace.map.x, fromPlace.map.y]]
      .concat(vias.map(function (via) { return [via.x, via.y]; }))
      .concat([[toPlace.map.x, toPlace.map.y]]);

    return {
      routeTitle: spec.title || ('Route map · ' + (blueprint.routeTitle || blueprint.mode)),
      path: spec.path || smoothPath(points),
      markers: markers
    };
  }

  function buildCorridor(fromId, toId, blueprint) {
    const corridorId = fromId + '-' + toId;
    const fromPlace = PLACES[fromId];
    const toPlace = PLACES[toId];
    const built = buildLegs(fromId, toId, blueprint, corridorId);
    const reverse = built.reverse;
    const legs = built.legs;
    const totalMinutes = sum(legs, 'durationMinutes');
    const totalCost = sum(legs, 'costInr');

    const summary = {
      from: { id: fromPlace.id, name: fromPlace.name, area: fromPlace.area },
      to: { id: toPlace.id, name: toPlace.name, area: toPlace.area },
      totalMinutes: totalMinutes,
      estimatedCostInr: totalCost,
      rating: blueprint.rating,
      mode: blueprint.mode,
      routeName: blueprint.routeName,
      category: blueprint.category,
      tags: blueprint.tags.slice(),
      description: built.costText + ' · ' + blueprint.blurb + ' (' + blueprint.rating.toFixed(1) + '/5)',
      footnote: blueprint.footnote,
      stopsText: stopsText(legs),
      legs: legs
    };

    const alternatives = blueprint.alternatives.map(function (item, index) {
      const ordered = reverse ? item.legs.slice().reverse() : item.legs.slice();
      return {
        id: corridorId + '-option-' + (index + 1),
        name: item.name,
        minutes: sum(ordered, 'min'),
        costInr: sum(ordered, 'cost'),
        rating: item.rating,
        tone: item.tone,
        tags: item.tags.slice(),
        featured: index === 0,
        legs: ordered.map(function (part) {
          return {
            mode: part.mode,
            label: part.label,
            durationMinutes: part.min,
            costInr: part.cost
          };
        }),
        walkCost: costText(ordered),
        note: (reverse && item.revNote) ? item.revNote : item.note,
        noteType: item.noteType
      };
    });

    const cmp = blueprint.compare;
    const comparison = [
      {
        id: 'combined',
        name: 'Combined',
        costInr: totalCost,
        minutes: totalMinutes,
        rating: blueprint.rating,
        icon: 'layers',
        subtitle: alternatives[0] ? alternatives[0].name : blueprint.routeName,
        insight: blueprint.combinedInsight || (alternatives[0] ? alternatives[0].note : '')
      },
      {
        id: 'car',
        name: 'Car Only',
        costInr: cmp.car.cost,
        minutes: cmp.car.min,
        rating: cmp.car.rating,
        icon: 'car',
        subtitle: 'Cab / own car',
        insight: cmp.car.insight
      },
      {
        id: 'bike',
        name: 'Bike Only',
        costInr: cmp.bike.cost,
        minutes: cmp.bike.min,
        rating: cmp.bike.rating,
        icon: 'bike',
        subtitle: cmp.bike.subtitle || 'Two-wheeler',
        insight: cmp.bike.insight
      },
      {
        id: 'walk',
        name: 'Walk Only',
        costInr: 0,
        minutes: cmp.walk.min,
        rating: cmp.walk.rating,
        icon: 'walk',
        subtitle: 'Free · ' + cmp.walk.km + ' km walk',
        insight: cmp.walk.insight
      }
    ];

    const alerts = blueprint.alerts.map(function (item, index) {
      return {
        id: corridorId + '-alert-' + (index + 1),
        type: item.type,
        title: alertTitle(item.type),
        location: item.location,
        message: item.message,
        severity: item.severity,
        severityLabel: capitalize(item.severity),
        sample: true,
        impact: (reverse && item.revImpact) ? item.revImpact : item.impact
      };
    });

    return {
      summary: summary,
      alternatives: alternatives,
      comparison: comparison,
      alerts: alerts,
      map: buildMap(fromId, toId, blueprint)
    };
  }

  /* ---------- Route blueprints (one per unordered pair) ---------- */

  const BLUEPRINTS = [
    {
      pair: ['howrah', 'sealdah'],
      mode: 'Ferry + Bus',
      routeName: 'Hooghly Ferry + 12C Bus',
      category: 'River + Road',
      rating: 3.9,
      tags: ['Scenic', 'Avoids Howrah Bridge traffic'],
      blurb: 'Hooghly ferry crossing plus a short bus ride to Sealdah',
      footnote: 'Ferries every 15–20 min · buses every 5–8 min · check river weather in monsoon',
      combinedInsight: 'The ferry skips Howrah Bridge congestion and drops you a short bus ride from Sealdah.',
      legs: [
        leg('walk', 'Walk', 'Howrah Junction', 'Howrah Ferry Ghat', 4, 0, 'Station forecourt', 'Ferry jetty',
          'Follow the signs from the station forecourt to the Howrah ferry jetty.',
          'Leave the ferry jetty and follow signs back to the Howrah station forecourt.'),
        leg('ferry', 'Ferry · Hooghly', 'Howrah Ferry Ghat', 'Armenian Ghat', 9, 7, 'Jetty 2', 'Ferry landing',
          'Board the Hooghly ferry toward Armenian Ghat and cross under the Howrah Bridge.',
          'Board the Hooghly ferry toward Howrah and cross under the Howrah Bridge.', { line: 'Hooghly Ferry', short: 'Ferry' }),
        leg('bus', 'Bus · 12C', 'Armenian Ghat', 'Sealdah bus stand', 13, 10, 'Ferry landing bus stop', 'Bus stand',
          'Take a Sealdah-bound 12C bus from the Armenian Ghat stop and alight at Sealdah bus stand.',
          'Take a Howrah-bound 12C bus from Sealdah bus stand and alight at Armenian Ghat.', { line: '12C', short: '12C Bus' }),
        leg('walk', 'Walk', 'Sealdah bus stand', 'Sealdah Station', 3, 0, 'Sealdah bus stand', 'Main entrance',
          'Walk from the bus stand to the Sealdah Station main entrance.',
          'Walk from the Sealdah Station main entrance to the bus stand.')
      ],
      alternatives: [
        opt('Ferry + Bus', 3.9, 'amber', ['Scenic', 'Avoids Howrah Bridge traffic'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('ferry', 'Ferry · Hooghly', 9, 7, 'Ferry'),
          oleg('bus', 'Bus · 12C', 13, 10, '12C Bus'),
          oleg('walk', 'Walk', 3, 0)
        ], 'Hooghly ferry crossing avoids Howrah Bridge queues', 'positive'),
        opt('Bus / Auto via Howrah Bridge', 3.4, 'sage', ['Lowest transit fare'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('bus', 'Bus / Auto', 24, 15, 'Bus'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Bridge traffic can add 10+ minutes during peak hours'),
        opt('Ferry + Shared Auto', 3.7, 'blue', ['Faster in light traffic'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('ferry', 'Ferry · Hooghly', 9, 7, 'Ferry'),
          oleg('auto', 'Shared Auto', 15, 12, 'Shared Auto'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Shared autos from Armenian Ghat run frequently and can skip bus queues', 'positive')
      ],
      compare: {
        car: { cost: 180, min: 26, rating: 3.0, insight: 'Door-to-door, but Howrah Bridge and B.B.D. Bagh traffic can add 10–15 minutes in showers.' },
        bike: { cost: 25, min: 22, rating: 3.1, insight: 'Quickest across the bridge, though the wet steel deck and potholes demand caution.' },
        walk: { km: 6.4, min: 84, rating: 3.2, insight: 'Too long for a luggage-friendly trip; footpaths near the bridge are crowded and uneven.' }
      },
      alerts: [
        alert('waterlogging', 'Howrah Bridge approach', 'Slow traffic and shallow water on the Howrah Bridge approach. Ferry crossings bypass the bridge queue.', 'medium', 'Your ferry leg bypasses the bridge delay'),
        alert('potholes', 'Sealdah bus stand exit', 'Minor potholes on the final walk from the bus stand to the main entrance.', 'low', 'Take care on the final walk')
      ],
      map: {
        via: [{ x: 332, y: 232, label: 'Armenian Ghat · change', labelDy: 26, revDy: 26 }]
      }
    },

    {
      pair: ['howrah', 'park-street'],
      mode: 'Metro',
      routeName: 'Green + Blue Line',
      category: 'Rail / Dedicated',
      rating: 4.7,
      tags: ['Fastest', 'Avoids waterlogging'],
      blurb: 'Underground Metro track + clean station walkways',
      footnote: 'Trains every 4–6 min · clean station walkways · best choice on monsoon days',
      routeTitle: 'Metro (Green + Blue Line)',
      combinedInsight: 'Dedicated track, clean stations and a direct river crossing — best balance of time and cost.',
      legs: [
        leg('walk', 'Walk', 'Howrah Junction', 'Howrah Metro Station', 4, 0, 'Station forecourt', 'Green Line entrance',
          'Follow the covered walkway from the railway station forecourt to the Green Line entrance.',
          'Follow the covered walkway from the Green Line entrance back to the railway station forecourt.'),
        leg('metro', 'Metro · Green Line', 'Howrah Metro Station', 'Esplanade', 8, 15, 'Sector V-bound platform', 'Paid concourse',
          'Board toward Sector V. The line crosses under the Hooghly River.',
          'Board toward Howrah Maidan. The line crosses under the Hooghly River.', { line: 'Green Line', short: 'Green Line' }),
        leg('metro', 'Metro · Blue Line', 'Esplanade', 'Park Street Metro', 6, 10, 'Dum Dum / Dakshineswar-bound platform', 'Gate 2',
          'Take any northbound Blue Line train two stops to Park Street.',
          'Take any southbound Blue Line train two stops to Esplanade.', { line: 'Blue Line', short: 'Blue Line' }),
        leg('walk', 'Walk', 'Park Street Metro', 'Park Street', 4, 0, 'Gate 2', 'Park Street crossing',
          'Exit at Gate 2 and continue along the lit footpath. Watch for minor potholes near the crossing.',
          'Continue along the lit footpath to Gate 2. Watch for minor potholes near the crossing.')
      ],
      alternatives: [
        opt('Metro (Green + Blue Line)', 4.7, 'amber', ['Fastest', 'Avoids waterlogging'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('metro', 'Metro · Green Line', 8, 15, 'Green Line'),
          oleg('metro', 'Metro · Blue Line', 6, 10, 'Blue Line'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Underground river crossing & Esplanade interchange bypass surface waterlogging', 'positive'),
        opt('Suburban + Bus / Auto', 3.4, 'sage', ['Lowest transit fare'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('train', 'Suburban', 14, 5, 'Suburban'),
          oleg('bus', 'Bus / Auto', 12, 13, 'Bus / Auto'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Passes Esplanade surface road — allow ~5 extra mins due to sample alert', 'warning'),
        opt('Auto + Toto + Rickshaw (Local)', 3.5, 'sage', ['Door-to-door', 'Hyperlocal'], [
          oleg('toto', 'Toto · E-Rickshaw', 7, 10, 'Toto'),
          oleg('auto', 'Shared Auto', 12, 15, 'Shared Auto'),
          oleg('rickshaw', 'Cycle Rickshaw', 6, 10, 'Cycle Rickshaw')
        ], 'Hyperlocal last-mile connection using Toto, Shared Auto, and Cycle Rickshaw', 'positive'),
        opt('Hooghly Ferry + Bus', 3.6, 'blue', ['Scenic river crossing'], [
          oleg('walk', 'Walk', 5, 0),
          oleg('ferry', 'Ferry', 12, 7, 'Ferry'),
          oleg('bus', 'Bus', 18, 15, 'Bus'),
          oleg('walk', 'Walk', 5, 0)
        ], 'Final bus segment skirts Esplanade corridor', 'warning', { revNote: 'Initial bus segment skirts Esplanade corridor' })
      ],
      compare: {
        car: { cost: 196, min: 29, rating: 3.1, insight: 'Door-to-door comfort, but surface traffic near Esplanade can add 5–10 minutes during showers.' },
        bike: { cost: 27, min: 19, rating: 3.3, insight: 'Fastest in dry weather, though wet roads and potholes lower the comfort rating.' },
        walk: { km: 5.9, min: 78, rating: 3.5, insight: 'Zero fare and no transfers; expect shallow puddles along parts of the central footpath.' }
      },
      alerts: [
        alert('waterlogging', 'Near Esplanade Crossing', 'Slow road traffic and shallow surface water near Esplanade approach. Metro routes bypass this delay.', 'medium', 'Your metro route bypasses this delay'),
        alert('potholes', 'Park Street approach', 'Minor potholes reported on the final walking stretch. Use the lit footpath near Gate 2.', 'low', 'Take care on the final 4 min walk')
      ],
      map: {
        title: 'Route map · Metro (Green + Blue Line)',
        path: 'M 250 208 C 290 213 312 222 342 231 S 360 235 368 237 C 368 270 374 304 384 338',
        startDy: -16,
        endDy: 27,
        reverseStartDy: 27,
        reverseEndDy: -16,
        via: [{ x: 368, y: 237, label: 'Esplanade · change', labelDy: 26, revDy: -16 }]
      }
    },

    {
      pair: ['howrah', 'saltlake'],
      mode: 'Bus + Metro',
      routeName: 'Howrah Bridge bus + East-West Line',
      category: 'Road + Rail',
      rating: 4.1,
      tags: ['Direct East-West link', 'Avoids Ultadanga traffic'],
      blurb: 'Bus over Howrah Bridge, then direct East-West Metro to Sector V',
      footnote: 'Bus every 8–10 min · East-West trains every 6–8 min · buffer for Howrah Bridge traffic',
      routeTitle: 'Metro (East-West Line) + Howrah Bridge bus',
      combinedInsight: 'The East-West Metro covers the long eastern stretch underground, skipping E.M. Bypass traffic.',
      legs: [
        leg('walk', 'Walk', 'Howrah Junction', 'Howrah bus stand', 4, 0, 'Station forecourt', 'Howrah Bridge-bound stop',
          'Walk from the station forecourt to the Howrah Bridge-bound bus stop.',
          'Walk from the Howrah Bridge-bound bus stop back to the station forecourt.'),
        leg('bus', 'Bus · AC-12', 'Howrah bus stand', 'Sealdah bus stand', 16, 15, 'Howrah Bridge-bound stop', 'Sealdah bus stand',
          'Take the Sealdah-bound bus across Howrah Bridge and alight at Sealdah bus stand.',
          'Take the Howrah-bound bus across Howrah Bridge and alight near Howrah Junction.', { line: 'AC-12', short: 'AC-12 Bus' }),
        leg('walk', 'Walk', 'Sealdah bus stand', 'Sealdah Metro', 4, 0, 'Main gate side', 'East-West Metro entrance',
          'Follow the metro signs from the bus stand to the East-West Metro entrance.',
          'Exit the East-West Metro entrance and walk toward the Sealdah bus stand.'),
        leg('metro', 'Metro · East-West Line', 'Sealdah Metro', 'Salt Lake Sector V', 16, 15, 'Sector V-bound platform', 'Gate 1',
          'Board toward Salt Lake Sector V. Stay on through Salt Lake Stadium and Karunamoyee.',
          'Board toward Sealdah. The East-West Metro runs direct from Salt Lake Sector V to Sealdah.', { line: 'East-West Line', short: 'East-West Metro' }),
        leg('walk', 'Walk', 'Salt Lake Sector V', 'Sector V hub', 4, 0, 'Gate 1', 'College More',
          'Exit at Gate 1 and walk toward College More using the covered footpath.',
          'Walk from College More to Gate 1 under the covered footpath.')
      ],
      alternatives: [
        opt('Bus + East-West Metro', 4.1, 'amber', ['Direct East-West link'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('bus', 'Bus · AC-12', 16, 15, 'AC-12 Bus'),
          oleg('walk', 'Walk', 4, 0),
          oleg('metro', 'Metro · East-West Line', 16, 15, 'East-West Metro'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Howrah Bridge bus links to the direct East-West Metro at Sealdah', 'positive'),
        opt('Bus / Auto via E.M. Bypass', 3.2, 'sage', ['Single seat'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('bus', 'Bus / Auto', 44, 25, 'Bus'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Direct but slow; bridge and E.M. Bypass traffic can stretch the ride in showers'),
        opt('Ferry + East-West Metro', 3.7, 'blue', ['Scenic river crossing'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('ferry', 'Ferry · Hooghly', 9, 7, 'Ferry'),
          oleg('bus', 'Bus · 12C', 12, 10, '12C Bus'),
          oleg('metro', 'Metro · East-West Line', 16, 15, 'East-West Metro'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Ferry timings can shift in heavy monsoon weather')
      ],
      compare: {
        car: { cost: 300, min: 40, rating: 2.9, insight: 'Long haul across Howrah Bridge and E.M. Bypass; showers can add 15+ minutes.' },
        bike: { cost: 45, min: 38, rating: 2.8, insight: 'Doable in dry weather, but the bridge ramp and Sector V approach are slick in rain.' },
        walk: { km: 10.2, min: 138, rating: 2.7, insight: 'Too far for a practical walk; the river crossing is not pedestrian-friendly.' }
      },
      alerts: [
        alert('waterlogging', 'Howrah Bridge approach', 'Slow traffic and shallow water on the Howrah Bridge approach. Your bus leg may run behind schedule.', 'medium', 'Your bus leg may run 5–8 min late'),
        alert('potholes', 'Sector V College More', 'Minor potholes on the final stretch from Gate 1 to College More.', 'low', 'Take care on the final walk')
      ],
      map: {
        path: 'M 250 208 C 276 218 300 226 316 224 C 346 220 372 214 392 206 C 448 194 498 170 540 152 S 592 134 620 128',
        startDy: -16,
        endDy: -16,
        via: [
          { x: 316, y: 224, label: 'Howrah Bridge', labelDy: 28, revDy: 28 },
          { x: 392, y: 206, label: 'Sealdah · change', labelDy: -16, revDy: -16 },
          { x: 540, y: 152, label: 'Salt Lake Stadium', labelDy: 26, revDy: 26 }
        ]
      }
    },

    {
      pair: ['howrah', 'airport'],
      mode: 'Metro + Feeder',
      routeName: 'Green + Blue Line + Airport feeder',
      category: 'Rail + Feeder',
      rating: 4.3,
      tags: ['Fastest', 'Avoids waterlogging'],
      blurb: 'Underground Metro across the city, then a short airport feeder',
      footnote: 'Trains every 4–6 min · feeder every 10–12 min · allow buffer time for security',
      routeTitle: 'Metro (Green + Blue Line) + Airport feeder',
      combinedInsight: 'Two Metro lines cross the city underground before a short feeder hop to Terminal 1.',
      legs: [
        leg('walk', 'Walk', 'Howrah Junction', 'Howrah Metro Station', 4, 0, 'Station forecourt', 'Green Line entrance',
          'Follow the covered walkway from the railway station forecourt to the Green Line entrance.',
          'Follow the covered walkway from the Green Line entrance back to the railway station forecourt.'),
        leg('metro', 'Metro · Green Line', 'Howrah Metro Station', 'Esplanade', 8, 15, 'Sector V-bound platform', 'Paid concourse',
          'Board toward Sector V. The line crosses under the Hooghly River.',
          'Board toward Howrah Maidan. The line crosses under the Hooghly River.', { line: 'Green Line', short: 'Green Line' }),
        leg('metro', 'Metro · Blue Line', 'Esplanade', 'Dum Dum Metro', 22, 15, 'Dum Dum / Dakshineswar-bound platform', 'Gate 3',
          'Board toward Dum Dum / Dakshineswar and alight at Dum Dum.',
          'Board toward Esplanade / Kavi Subhash and alight at Esplanade.', { line: 'Blue Line', short: 'Blue Line' }),
        leg('bus', 'Bus / Shared Auto', 'Dum Dum Metro', 'Airport Terminal 1', 10, 17, 'Gate 3 feeder stop', 'Terminal 1 kerbside',
          'Take the airport feeder bus or a shared auto to the Terminal 1 kerbside.',
          'Take the airport feeder bus or a shared auto from Terminal 1 to Dum Dum Metro Gate 3.', { line: 'Airport feeder', short: 'Airport feeder' }),
        leg('walk', 'Walk', 'Airport Terminal 1', 'Departures', 4, 0, 'Kerbside', 'Departure gates',
          'Enter through Gate 1 and follow signs to your airline departures counter.',
          'Exit the terminal through Gate 1 and follow signs to the airport feeder kerbside.')
      ],
      alternatives: [
        opt('Metro (Green + Blue Line + Feeder)', 4.3, 'amber', ['Fastest', 'Avoids waterlogging'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('metro', 'Metro · Green Line', 8, 15, 'Green Line'),
          oleg('metro', 'Metro · Blue Line', 22, 15, 'Blue Line'),
          oleg('bus', 'Bus / Shared Auto', 10, 17, 'Airport feeder'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Underground Metro for most of the trip; feeder bus handles the last 10 minutes', 'positive', { revNote: 'Feeder bus connects Terminal 1 to the Underground Metro at Dum Dum' }),
        opt('Ferry + Suburban + Auto', 3.5, 'sage', ['Lowest transit fare'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('ferry', 'Ferry · Hooghly', 9, 7, 'Ferry'),
          oleg('auto', 'Shared Auto', 12, 12, 'Auto'),
          oleg('train', 'Suburban', 12, 5, 'Suburban'),
          oleg('auto', 'Shared Auto', 12, 20, 'Auto'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Surface transfers at Sealdah and Dum Dum can slow down in showers'),
        opt('Bus / Auto via Howrah Bridge', 3.0, 'blue', ['Single seat'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('bus', 'Bus / Auto', 52, 35, 'Bus'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Direct but slow; bridge, B.B.D. Bagh and Dum Dum traffic add delays')
      ],
      compare: {
        car: { cost: 450, min: 38, rating: 3.1, insight: 'Longer run from Howrah; bridge traffic near B.B.D. Bagh is the main variable.' },
        bike: { cost: 55, min: 42, rating: 2.8, subtitle: 'Two-wheeler (no airport access)', insight: 'Not ideal with luggage, and airport drop-off rules restrict two-wheelers.' },
        walk: { km: 11.4, min: 150, rating: 2.6, insight: 'Impractical with baggage and exposed to showers for most of the route.' }
      },
      alerts: [
        alert('waterlogging', 'B.B.D. Bagh / Esplanade crossing', 'Slow road traffic and shallow water near B.B.D. Bagh. Your Metro legs bypass this delay.', 'medium', 'Your metro route bypasses this delay'),
        alert('potholes', 'Airport feeder road', 'Patchy road surface on the last 1 km of the feeder route. Hold handrails and allow extra time.', 'low', 'Affects the 10 min airport feeder')
      ],
      map: {
        path: 'M 250 208 C 290 222 334 234 368 237 C 392 230 404 198 420 168 C 434 136 448 112 462 86',
        startDy: -16,
        endDy: -16,
        via: [
          { x: 368, y: 237, label: 'Esplanade · change', labelDy: 26, revDy: -16 },
          { x: 420, y: 168, label: 'Dum Dum · change', labelDy: -16, revDy: 26 }
        ]
      }
    },

    {
      pair: ['howrah', 'esplanade'],
      mode: 'Metro',
      routeName: 'Green Line',
      category: 'Rail / Dedicated',
      rating: 4.6,
      tags: ['Fastest', 'Avoids waterlogging'],
      blurb: 'Direct underground crossing beneath the Hooghly River',
      footnote: 'Trains every 4–6 min · single direct hop under the river',
      routeTitle: 'Metro (Green Line)',
      combinedInsight: 'A single underground hop under the Hooghly beats every road option at peak hours.',
      legs: [
        leg('walk', 'Walk', 'Howrah Junction', 'Howrah Metro Station', 4, 0, 'Station forecourt', 'Green Line entrance',
          'Follow the covered walkway from the railway station forecourt to the Green Line entrance.',
          'Follow the covered walkway from the Green Line entrance back to the railway station forecourt.'),
        leg('metro', 'Metro · Green Line', 'Howrah Metro Station', 'Esplanade Metro', 8, 15, 'Sector V-bound platform', 'Paid concourse',
          'Board toward Sector V. The line crosses under the Hooghly River.',
          'Board toward Howrah Maidan. The line crosses under the Hooghly River.', { line: 'Green Line', short: 'Green Line' }),
        leg('walk', 'Walk', 'Esplanade Metro', 'Esplanade', 3, 0, 'Green Line exit', 'Esplanade crossing',
          'Exit the Green Line concourse and follow signs to the Esplanade crossing.',
          'Enter the Green Line concourse from the Esplanade crossing and follow signs to the platform.')
      ],
      alternatives: [
        opt('Metro (Green Line)', 4.6, 'amber', ['Fastest', 'Avoids waterlogging'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('metro', 'Metro · Green Line', 8, 15, 'Green Line'),
          oleg('walk', 'Walk', 3, 0)
        ], 'Direct underground hop; no river-bridge traffic', 'positive'),
        opt('Ferry + Walk', 4.0, 'blue', ['Cheapest', 'Scenic river crossing'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('ferry', 'Ferry · Hooghly', 9, 7, 'Ferry'),
          oleg('walk', 'Walk', 5, 0)
        ], 'Short Hooghly crossing with a flat walk along the ghats', 'positive'),
        opt('Bus via Howrah Bridge', 3.3, 'sage', ['Single seat'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('bus', 'Bus / Auto', 16, 15, 'Bus'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Howrah Bridge traffic can add 10+ minutes in peak hours')
      ],
      compare: {
        car: { cost: 120, min: 18, rating: 2.9, insight: 'Short distance, but Howrah Bridge traffic makes journey time unpredictable.' },
        bike: { cost: 18, min: 12, rating: 3.0, insight: 'Fast outside peak hours; wet bridge deck calls for slow riding.' },
        walk: { km: 3.4, min: 46, rating: 3.4, insight: 'Flat riverside walk via the Howrah Bridge footpath; crowded but doable.' }
      },
      alerts: [
        alert('waterlogging', 'Howrah Bridge approach', 'Slow traffic and shallow water on the Howrah Bridge approach. The Green Line runs underground beneath the river.', 'medium', 'Your metro route bypasses this delay'),
        alert('potholes', 'Esplanade bus terminus', 'Minor potholes on the final walk from the Green Line exit to Esplanade crossing.', 'low', 'Take care on the final walk')
      ],
      map: {
        path: 'M 250 208 C 282 214 334 232 368 237',
        startDy: -16,
        endDy: 26,
        reverseStartDy: 26,
        reverseEndDy: -16,
        via: [{ x: 290, y: 218, label: 'Hooghly River', labelDy: 26, revDy: 26 }]
      }
    },

    {
      pair: ['sealdah', 'saltlake'],
      mode: 'Metro',
      routeName: 'East-West Line',
      category: 'Rail / Dedicated',
      rating: 4.5,
      tags: ['Fastest', 'Avoids waterlogging'],
      blurb: 'Direct underground link to Salt Lake Sector V',
      footnote: 'Trains every 5–7 min · direct underground link · avoids Ultadanga surface traffic',
      routeTitle: 'Metro (East-West Line)',
      combinedInsight: 'Direct underground link to Sector V, with no river crossing and no surface waterlogging.',
      legs: [
        leg('walk', 'Walk', 'Sealdah Station', 'Sealdah Metro', 4, 0, 'Main concourse', 'East-West Metro entrance',
          'Follow the metro signage from the main concourse to the East-West Metro entrance.',
          'Exit the East-West Metro entrance and follow signs to the Sealdah main concourse.'),
        leg('metro', 'Metro · East-West Line', 'Sealdah Metro', 'Salt Lake Sector V', 16, 15, 'Sector V-bound platform', 'Paid concourse',
          'Board toward Salt Lake Sector V. Stay on through Salt Lake Stadium and Karunamoyee.',
          'Board toward Sealdah. The East-West Metro runs direct from Salt Lake Sector V to Sealdah.', { line: 'East-West Line', short: 'East-West Metro' }),
        leg('walk', 'Walk', 'Salt Lake Sector V', 'Sector V hub', 4, 0, 'Gate 1', 'College More',
          'Exit at Gate 1 and walk toward College More using the covered footpath.',
          'Walk from College More to Gate 1 under the covered footpath.')
      ],
      alternatives: [
        opt('Metro (East-West Line)', 4.5, 'amber', ['Fastest', 'Avoids waterlogging'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('metro', 'Metro · East-West Line', 16, 15, 'East-West Metro'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Direct underground link bypasses Ultadanga surface waterlogging', 'positive'),
        opt('Suburban + Bus / Auto', 3.4, 'sage', ['Lowest transit fare'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('train', 'Suburban', 14, 5, 'Suburban'),
          oleg('bus', 'Bus / Auto', 12, 13, 'Bus / Auto'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Cheapest option — surface stretch via Ultadanga can add ~5 mins in showers'),
        opt('Bus / Shared Auto', 3.0, 'blue', ['Fewest changes'], [
          oleg('walk', 'Walk', 5, 0),
          oleg('auto', 'Shared Auto', 13, 13, 'Shared Auto'),
          oleg('bus', 'Bus', 19, 0, 'Bus'),
          oleg('walk', 'Walk', 5, 0)
        ], 'Single seat most of the way; stop-and-go traffic near Karunamoyee')
      ],
      compare: {
        car: { cost: 240, min: 35, rating: 3.0, insight: 'Door-to-door, but the Ultadanga underpass slows sharply once showers begin.' },
        bike: { cost: 30, min: 28, rating: 3.2, insight: 'Quick on dry roads; standing water and potholes make the Sector V approach tricky.' },
        walk: { km: 4.8, min: 64, rating: 3.4, insight: 'Flat route via Bidhannagar Road, but exposed to showers for most of the walk.' }
      },
      alerts: [
        alert('waterlogging', 'Near Ultadanga Underpass', 'Slow surface traffic around the Ultadanga underpass. The East-West Metro bypasses this stretch.', 'medium', 'Your metro route bypasses this delay'),
        alert('potholes', 'Sector V Gate 1 approach', 'Minor potholes on the final walking stretch near College More. Use the covered footpath.', 'low', 'Take care on the final walk')
      ],
      map: {
        path: 'M 392 206 C 440 196 492 172 540 152 S 588 136 620 128',
        startDy: -16,
        endDy: -16,
        via: [{ x: 540, y: 152, label: 'Salt Lake Stadium', labelDy: 26, revDy: 26 }]
      }
    },

    {
      pair: ['sealdah', 'park-street'],
      mode: 'Bus / Auto',
      routeName: 'A.J.C. Bose Road bus',
      category: 'Road',
      rating: 3.8,
      tags: ['Fewest changes', 'Direct bus'],
      blurb: 'Direct bus down A.J.C. Bose Road with a short walk to Park Street',
      footnote: 'Buses every 6–8 min · direct ride · surface traffic can vary in showers',
      routeTitle: 'Bus / Auto (A.J.C. Bose Road)',
      combinedInsight: 'One direct bus links Sealdah and Park Street without a change at Esplanade.',
      legs: [
        leg('walk', 'Walk', 'Sealdah Station', 'Sealdah bus stand', 4, 0, 'Main concourse', 'A.J.C. Bose Road side',
          'Exit the main concourse and walk to the A.J.C. Bose Road bus stand.',
          'Walk from the A.J.C. Bose Road bus stand to the Sealdah main concourse.'),
        leg('bus', 'Bus · 12C', 'Sealdah bus stand', 'Park Street crossing', 14, 12, 'A.J.C. Bose Road side', 'Park Street bus stop',
          'Take a southbound bus down A.J.C. Bose Road and alight at Park Street crossing.',
          'Take a northbound bus up A.J.C. Bose Road and alight at the Sealdah bus stand.', { line: '12C / AC-12', short: '12C Bus' }),
        leg('walk', 'Walk', 'Park Street crossing', 'Park Street', 3, 0, 'Park Street bus stop', 'South Park Street',
          'Walk from the bus stop to the Park Street shops and cafes.',
          'Walk from Park Street to the bus stop on the main road.')
      ],
      alternatives: [
        opt('Bus / Auto (Direct)', 3.8, 'amber', ['Fewest changes', 'Direct bus'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('bus', 'Bus · 12C', 14, 12, '12C Bus'),
          oleg('walk', 'Walk', 3, 0)
        ], 'Direct bus down A.J.C. Bose Road with no change needed', 'positive'),
        opt('Auto + Blue Line', 3.9, 'sage', ['Avoids A.J.C. Bose Road traffic'], [
          oleg('walk', 'Walk', 3, 0),
          oleg('auto', 'Shared Auto', 8, 12, 'Auto'),
          oleg('walk', 'Walk', 2, 0),
          oleg('metro', 'Metro · Blue Line', 6, 10, 'Blue Line'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Shared auto connects Sealdah to the Blue Line at Esplanade, skipping A.J.C. Bose Road traffic', 'positive', { revNote: 'Blue Line to Esplanade plus a short shared auto links to Sealdah, skipping A.J.C. Bose Road traffic' }),
        opt('Shared Auto via Park Circus', 3.4, 'blue', ['Door-to-door', 'No transfers'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('auto', 'Shared Auto', 16, 18, 'Shared Auto'),
          oleg('walk', 'Walk', 3, 0)
        ], 'Shared autos may need a change at Park Circus during peak hours')
      ],
      compare: {
        car: { cost: 110, min: 14, rating: 3.0, insight: 'Short hop, but A.J.C. Bose Road and Park Circus signals slow sharply in rain.' },
        bike: { cost: 18, min: 12, rating: 3.1, insight: 'Quickest in light traffic; wet patches near Park Circus need care.' },
        walk: { km: 3.8, min: 52, rating: 3.3, insight: 'Manageable on a dry day, but footpaths along A.J.C. Bose Road are uneven in places.' }
      },
      alerts: [
        alert('waterlogging', 'Park Circus crossing', 'Slow traffic and shallow water around Park Circus. Your bus may run a few minutes late.', 'medium', 'Your bus may slow near Park Circus — allow 5 extra mins'),
        alert('potholes', 'Park Street approach', 'Minor potholes on the final walk from the bus stop to Park Street.', 'low', 'Take care on the final walk')
      ],
      map: {
        path: 'M 392 206 C 410 228 430 248 430 268 C 430 292 408 318 384 338',
        startDy: -16,
        endDy: 27,
        via: [{ x: 430, y: 268, label: 'Park Circus', labelDy: -16, revDy: -16 }]
      }
    },

    {
      pair: ['sealdah', 'airport'],
      mode: 'Suburban + Auto',
      routeName: 'Sealdah–Dum Dum local + Airport feeder',
      category: 'Rail + Road',
      rating: 4.1,
      tags: ['Fastest', 'Direct suburban link'],
      blurb: 'Suburban local to Dum Dum Cantt, then a short feeder hop to the terminal',
      footnote: 'Locals every 8–10 min · airport feeder every 10–12 min · allow extra time for luggage',
      routeTitle: 'Suburban (Sealdah–Dum Dum) + Airport feeder',
      combinedInsight: 'The suburban local skips city traffic and gets you to Dum Dum Cantt in about 12 minutes.',
      legs: [
        leg('walk', 'Walk', 'Sealdah Station', 'Sealdah suburban platform', 4, 0, 'Main concourse', 'North-bound platform',
          'Follow the suburban signs from the main concourse to the north-bound platforms.',
          'Exit the suburban platforms and follow signs to the Sealdah main concourse.'),
        leg('train', 'Suburban', 'Sealdah suburban platform', 'Dum Dum Cantt', 12, 5, 'North-bound platform', 'Station gate',
          'Take a Dum Dum-bound local train and alight at Dum Dum Cantt.',
          'Take a Sealdah-bound local train and alight at Sealdah.', { line: 'Sealdah–Dum Dum local', short: 'Suburban' }),
        leg('bus', 'Bus / Shared Auto', 'Dum Dum Cantt', 'Airport Terminal 1', 10, 17, 'Station gate', 'Terminal 1 kerbside',
          'Take the airport feeder bus or a shared auto to the Terminal 1 kerbside.',
          'Take the airport feeder bus or a shared auto from Terminal 1 to Dum Dum Cantt station.', { line: 'Airport feeder', short: 'Airport feeder' }),
        leg('walk', 'Walk', 'Airport Terminal 1', 'Departures', 4, 0, 'Kerbside', 'Departure gates',
          'Enter through Gate 1 and follow signs to your airline departures counter.',
          'Exit the terminal through Gate 1 and follow signs to the airport feeder kerbside.')
      ],
      alternatives: [
        opt('Suburban + Airport Feeder', 4.1, 'amber', ['Fastest', 'Direct suburban link'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('train', 'Suburban', 12, 5, 'Suburban'),
          oleg('bus', 'Bus / Shared Auto', 10, 17, 'Airport feeder'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Suburban local avoids city traffic before the short feeder hop', 'positive', { revNote: 'Airport feeder links to the suburban local at Dum Dum Cantt' }),
        opt('Suburban + Shared Auto', 3.8, 'sage', ['Faster when autos are waiting'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('train', 'Suburban', 12, 5, 'Suburban'),
          oleg('auto', 'Shared Auto', 14, 18, 'Auto'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Shared autos leave when full, so off-peak waits can stretch'),
        opt('Bus / Auto via E.M. Bypass', 3.1, 'blue', ['Single seat'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('bus', 'Bus / Auto', 40, 25, 'Bus'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Direct but slow; VIP Road and Ultadanga traffic can add 10+ minutes')
      ],
      compare: {
        car: { cost: 300, min: 30, rating: 3.0, insight: 'VIP Road is quick outside peak hours; add 10 minutes for showers.' },
        bike: { cost: 40, min: 30, rating: 2.8, subtitle: 'Two-wheeler (no airport access)', insight: 'Two-wheeler drop-off is restricted at the terminal; arrange a cab or feeder.' },
        walk: { km: 8.6, min: 116, rating: 2.7, insight: 'Too long with luggage; footpaths near the airport approach are inconsistent.' }
      },
      alerts: [
        alert('waterlogging', 'Ultadanga / VIP Road junction', 'Slow road traffic and shallow water near Ultadanga. The suburban train bypasses this stretch.', 'medium', 'Your train leg bypasses this delay'),
        alert('potholes', 'Airport feeder road', 'Patchy road surface on the last 1 km of the feeder route. Hold handrails and allow extra time.', 'low', 'Affects the final 10 min feeder hop')
      ],
      map: {
        path: 'M 392 206 C 404 194 418 184 424 170 C 432 140 448 112 462 86',
        startDy: -16,
        endDy: -16,
        reverseEndDy: 26,
        via: [{ x: 424, y: 170, label: 'Dum Dum Cantt · change', labelDy: -16, revDy: 26 }]
      }
    },

    {
      pair: ['sealdah', 'esplanade'],
      mode: 'Bus / Auto',
      routeName: 'B.B.D. Bagh corridor',
      category: 'Road',
      rating: 3.9,
      tags: ['Fewest changes', 'Cheapest'],
      blurb: 'Direct bus or shared auto down B.B.D. Bagh corridor',
      footnote: 'Buses every 4–6 min · short 1.8 km ride · surface traffic varies in showers',
      routeTitle: 'Bus / Auto (B.B.D. Bagh)',
      combinedInsight: 'A short direct bus or shared auto along B.B.D. Bagh beats walking in wet weather.',
      legs: [
        leg('walk', 'Walk', 'Sealdah Station', 'Sealdah bus stand', 3, 0, 'Main gate', 'B.B.D. Bagh-bound stop',
          'Exit at the main gate and walk to the B.B.D. Bagh-bound bus stop.',
          'Walk from the B.B.D. Bagh-bound bus stop to the Sealdah main gate.'),
        leg('bus', 'Bus / Shared Auto', 'Sealdah bus stand', 'Esplanade bus terminus', 10, 10, 'B.B.D. Bagh-bound stop', 'Bus terminus',
          'Take a B.B.D. Bagh-bound bus or shared auto and alight at Esplanade bus terminus.',
          'Take a Sealdah-bound bus or shared auto from Esplanade bus terminus and alight at Sealdah.', { line: 'B.B.D. Bagh corridor', short: 'Bus' }),
        leg('walk', 'Walk', 'Esplanade bus terminus', 'Esplanade', 3, 0, 'Bus terminus', 'Metro junction',
          'Walk from the bus terminus to the Esplanade Metro junction.',
          'Walk from the Esplanade Metro junction to the bus terminus.')
      ],
      alternatives: [
        opt('Bus / Shared Auto', 3.9, 'amber', ['Fewest changes', 'Cheapest'], [
          oleg('walk', 'Walk', 3, 0),
          oleg('bus', 'Bus / Shared Auto', 10, 10, 'Bus'),
          oleg('walk', 'Walk', 3, 0)
        ], 'Direct along B.B.D. Bagh with no change needed', 'positive'),
        opt('Shared Auto Direct', 3.7, 'sage', ['Faster in light traffic'], [
          oleg('walk', 'Walk', 3, 0),
          oleg('auto', 'Shared Auto', 9, 12, 'Shared Auto'),
          oleg('walk', 'Walk', 3, 0)
        ], 'Shared autos weave past bus queues on B.B.D. Bagh', 'positive'),
        opt('Bus + Short Walk', 3.5, 'blue', ['Flexible stop'], [
          oleg('walk', 'Walk', 3, 0),
          oleg('bus', 'Bus', 8, 10, 'Bus'),
          oleg('walk', 'Walk', 8, 0)
        ], 'Get off near B.B.D. Bagh and finish on foot if the bus is stuck in traffic')
      ],
      compare: {
        car: { cost: 90, min: 11, rating: 2.9, insight: 'Short trip, but B.B.D. Bagh one-ways and bus queues can double the time.' },
        bike: { cost: 15, min: 9, rating: 3.1, insight: 'Quick outside peak hours; watch for wet tram tracks and potholes.' },
        walk: { km: 1.8, min: 24, rating: 3.8, insight: 'Easy level walk along B.B.D. Bagh; use the foot overbridge at the bus terminus.' }
      },
      alerts: [
        alert('waterlogging', 'B.B.D. Bagh / Esplanade crossing', 'Slow traffic and shallow water at the B.B.D. Bagh crossing. Your bus or auto may take 5 minutes longer.', 'medium', 'Your bus or auto may take 5 extra mins'),
        alert('potholes', 'Esplanade bus terminus', 'Minor potholes on the final walk from the bus terminus to the Esplanade Metro junction.', 'low', 'Take care on the final walk')
      ],
      map: {
        path: 'M 392 206 C 388 214 378 226 368 237',
        startDy: -16,
        endDy: 27,
        reverseStartDy: 27,
        reverseEndDy: -16
      }
    },

    {
      pair: ['esplanade', 'park-street'],
      mode: 'Metro',
      routeName: 'Blue Line',
      category: 'Rail / Dedicated',
      rating: 4.5,
      tags: ['Fastest', 'Avoids waterlogging'],
      blurb: 'Two-stop Blue Line hop under Chowringhee',
      footnote: 'Trains every 3–5 min · direct underground link · avoids Park Street traffic',
      routeTitle: 'Metro (Blue Line)',
      combinedInsight: 'A two-stop underground hop beats Chowringhee traffic and costs less than a cab.',
      legs: [
        leg('walk', 'Walk', 'Esplanade', 'Esplanade Metro', 3, 0, 'Bus terminus', 'Blue Line entrance',
          'Walk to the Blue Line entrance beside the Esplanade bus terminus.',
          'Exit the Blue Line entrance and walk toward the Esplanade bus terminus.'),
        leg('metro', 'Metro · Blue Line', 'Esplanade Metro', 'Park Street Metro', 6, 10, 'Dum Dum / Dakshineswar-bound platform', 'Gate 2',
          'Take any northbound Blue Line train two stops to Park Street.',
          'Take any southbound Blue Line train two stops to Esplanade.', { line: 'Blue Line', short: 'Blue Line' }),
        leg('walk', 'Walk', 'Park Street Metro', 'Park Street', 4, 0, 'Gate 2', 'Park Street crossing',
          'Exit at Gate 2 and continue along the lit footpath to Park Street.',
          'Continue along the lit footpath to Gate 2.')
      ],
      alternatives: [
        opt('Metro (Blue Line)', 4.5, 'amber', ['Fastest', 'Avoids waterlogging'], [
          oleg('walk', 'Walk', 3, 0),
          oleg('metro', 'Metro · Blue Line', 6, 10, 'Blue Line'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Underground hop under Chowringhee skips Park Street traffic', 'positive'),
        opt('Bus / Shared Auto', 3.5, 'sage', ['Cheapest'], [
          oleg('walk', 'Walk', 3, 0),
          oleg('bus', 'Bus / Auto', 10, 10, 'Bus'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Surface traffic on J.L. Nehru Road can slow in showers'),
        opt('E-rickshaw + Walk', 3.3, 'blue', ['Door-to-door'], [
          oleg('walk', 'Walk', 2, 0),
          oleg('auto', 'E-rickshaw / Auto', 11, 20, 'E-rickshaw'),
          oleg('walk', 'Walk', 4, 0)
        ], 'No covered waiting area; exposed to showers along Chowringhee')
      ],
      compare: {
        car: { cost: 85, min: 10, rating: 2.9, insight: 'Short trip slowed by Chowringhee signals and Park Street parking.' },
        bike: { cost: 14, min: 8, rating: 3.0, insight: 'Fast when dry; wet roads and pedestrians near Park Street slow you down.' },
        walk: { km: 2.4, min: 32, rating: 3.7, insight: 'Flat walk down Chowringhee; sidewalks are busy but mostly shaded.' }
      },
      alerts: [
        alert('waterlogging', 'Park Street / Chowringhee crossing', 'Slow traffic and shallow water near the Park Street crossing. The Blue Line runs underground beneath this stretch.', 'medium', 'Your metro route bypasses this delay'),
        alert('potholes', 'Park Street approach', 'Minor potholes on the final walk from Gate 2 to Park Street.', 'low', 'Take care on the final walk')
      ],
      map: {
        path: 'M 368 237 C 372 268 378 306 384 338',
        startDy: -16,
        endDy: 27,
        reverseStartDy: 27,
        reverseEndDy: -16
      }
    },

    {
      pair: ['esplanade', 'saltlake'],
      mode: 'Bus + Metro',
      routeName: 'B.B.D. Bagh bus + East-West Line',
      category: 'Road + Rail',
      rating: 4.3,
      tags: ['Fastest', 'Avoids E.M. Bypass traffic'],
      blurb: 'Short bus hop to Sealdah, then direct East-West Metro to Salt Lake',
      footnote: 'Buses every 4–6 min · East-West trains every 6–8 min · avoids E.M. Bypass traffic',
      routeTitle: 'Metro (East-West Line) + B.B.D. Bagh bus',
      combinedInsight: 'A quick bus to Sealdah unlocks the direct East-West Metro, skipping E.M. Bypass jams.',
      legs: [
        leg('walk', 'Walk', 'Esplanade', 'Esplanade bus stop', 4, 0, 'Metro junction', 'B.B.D. Bagh-bound stop',
          'Walk from the Esplanade Metro junction to the B.B.D. Bagh-bound bus stop.',
          'Walk from the B.B.D. Bagh-bound bus stop to the Esplanade Metro junction.'),
        leg('bus', 'Bus', 'Esplanade bus stop', 'Sealdah bus stand', 10, 10, 'B.B.D. Bagh-bound stop', 'Main gate side',
          'Take a Sealdah-bound bus along B.B.D. Bagh and alight at Sealdah bus stand.',
          'Take an Esplanade-bound bus from Sealdah bus stand and alight near Esplanade.', { line: 'B.B.D. Bagh corridor', short: 'Bus' }),
        leg('walk', 'Walk', 'Sealdah bus stand', 'Sealdah Metro', 4, 0, 'Main gate side', 'East-West Metro entrance',
          'Follow the metro signs from the bus stand to the East-West Metro entrance.',
          'Exit the East-West Metro entrance and walk toward the Sealdah bus stand.'),
        leg('metro', 'Metro · East-West Line', 'Sealdah Metro', 'Salt Lake Sector V', 16, 15, 'Sector V-bound platform', 'Gate 1',
          'Board toward Salt Lake Sector V. Stay on through Salt Lake Stadium and Karunamoyee.',
          'Board toward Sealdah. The East-West Metro runs direct from Salt Lake Sector V to Sealdah.', { line: 'East-West Line', short: 'East-West Metro' }),
        leg('walk', 'Walk', 'Salt Lake Sector V', 'Sector V hub', 4, 0, 'Gate 1', 'College More',
          'Exit at Gate 1 and walk toward College More using the covered footpath.',
          'Walk from College More to Gate 1 under the covered footpath.')
      ],
      alternatives: [
        opt('Bus + East-West Metro', 4.3, 'amber', ['Fastest', 'Avoids E.M. Bypass traffic'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('bus', 'Bus', 10, 10, 'Bus'),
          oleg('walk', 'Walk', 4, 0),
          oleg('metro', 'Metro · East-West Line', 16, 15, 'East-West Metro'),
          oleg('walk', 'Walk', 4, 0)
        ], 'B.B.D. Bagh bus links to the direct East-West Metro at Sealdah', 'positive'),
        opt('Direct Bus via E.M. Bypass', 3.3, 'sage', ['Single seat'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('bus', 'Bus', 38, 20, 'Bus'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Bypasses Sealdah, but E.M. Bypass traffic can add 10+ minutes in showers'),
        opt('Metro + Shared Auto via Dum Dum', 3.4, 'blue', ['Avoids Sealdah transfer'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('metro', 'Metro · Blue Line', 22, 15, 'Blue Line'),
          oleg('auto', 'Shared Auto', 20, 25, 'Auto'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Longer loop north of the city; only worth it when Sealdah buses are disrupted')
      ],
      compare: {
        car: { cost: 280, min: 34, rating: 3.0, insight: 'E.M. Bypass moves well outside peak hours; showers add 10–15 minutes.' },
        bike: { cost: 40, min: 30, rating: 3.0, insight: 'Fastest in dry weather; E.M. Bypass flyovers are windy and wet in rain.' },
        walk: { km: 7.6, min: 104, rating: 2.9, insight: 'Long, exposed walk along busy arterials; plan for 2+ hours.' }
      },
      alerts: [
        alert('waterlogging', 'Moulali crossing', 'Slow traffic and shallow water near Moulali crossing. Your bus leg may run about 5 minutes late.', 'medium', 'Allow ~5 extra mins on the bus leg'),
        alert('potholes', 'Sector V Gate 1 approach', 'Minor potholes on the final walking stretch near College More. Use the covered footpath.', 'low', 'Take care on the final walk')
      ],
      map: {
        path: 'M 368 237 C 384 228 392 218 392 206 C 440 196 492 172 540 152 S 588 136 620 128',
        startDy: 26,
        endDy: -16,
        via: [
          { x: 392, y: 206, label: 'Sealdah · change', labelDy: -16, revDy: -16 },
          { x: 540, y: 152, label: 'Salt Lake Stadium', labelDy: 26, revDy: 26 }
        ]
      }
    },

    {
      pair: ['esplanade', 'airport'],
      mode: 'Metro + Bus',
      routeName: 'Blue Line + Airport feeder',
      category: 'Rail + Feeder',
      rating: 4.2,
      tags: ['Fastest', 'Avoids waterlogging'],
      blurb: 'Dedicated metro for most of the trip',
      footnote: 'Airport feeder every 10–12 min · add buffer time for terminal security',
      routeTitle: 'Metro (Blue Line) + Airport feeder',
      combinedInsight: 'Dedicated metro for most of the trip, with a short feeder hop to Terminal 1.',
      legs: [
        leg('walk', 'Walk', 'Esplanade', 'Esplanade Metro', 4, 0, 'Bus stand', 'Blue Line entrance',
          'Walk to the Blue Line entrance beside the Esplanade bus terminus.',
          'Exit the Blue Line entrance and walk toward the Esplanade bus terminus.'),
        leg('metro', 'Metro · Blue Line', 'Esplanade Metro', 'Dum Dum Metro', 22, 15, 'Dum Dum-bound platform', 'Gate 3',
          'Board toward Dum Dum / Dakshineswar and alight at Dum Dum.',
          'Board toward Esplanade / Kavi Subhash and alight at Esplanade.', { line: 'Blue Line', short: 'Blue Line' }),
        leg('bus', 'Bus / Shared Auto', 'Dum Dum Metro', 'Airport Terminal 1', 10, 17, 'Gate 3 feeder stop', 'Terminal 1 kerbside',
          'Take the airport feeder bus or a shared auto; both stop at the Terminal 1 kerbside.',
          'Take the airport feeder bus or a shared auto from Terminal 1 to Dum Dum Metro Gate 3.', { line: 'Airport feeder', short: 'Airport feeder' }),
        leg('walk', 'Walk', 'Airport Terminal 1', 'Departures', 4, 0, 'Kerbside', 'Departure gates',
          'Enter through Gate 1 and follow signs to your airline departures counter.',
          'Exit the terminal through Gate 1 and follow signs to the airport feeder kerbside.')
      ],
      alternatives: [
        opt('Metro (Blue Line) + Airport Feeder', 4.2, 'amber', ['Fastest', 'Avoids waterlogging'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('metro', 'Metro · Blue Line', 22, 15, 'Blue Line'),
          oleg('bus', 'Bus / Shared Auto', 10, 17, 'Airport feeder'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Dedicated metro most of the way; feeder bus handles the last 10 minutes', 'positive', { revNote: 'Feeder bus connects Terminal 1 to the Blue Line at Dum Dum' }),
        opt('Suburban + Auto', 3.5, 'sage', ['Lowest transit fare'], [
          oleg('walk', 'Walk', 5, 0),
          oleg('train', 'Suburban', 20, 5, 'Suburban'),
          oleg('auto', 'Shared Auto', 16, 19, 'Shared Auto'),
          oleg('walk', 'Walk', 5, 0)
        ], 'Cheaper, but surface roads near Dum Dum can slow in showers'),
        opt('Bus / Auto Only', 3.1, 'blue', ['Single seat'], [
          oleg('walk', 'Walk', 5, 0),
          oleg('bus', 'Bus', 40, 20, 'Bus'),
          oleg('walk', 'Walk', 10, 0)
        ], 'Direct but slow; passes the waterlogging-prone Dum Dum crossing')
      ],
      compare: {
        car: { cost: 380, min: 32, rating: 3.3, insight: 'Quickest door-to-door outside peak hours; allow extra time at the Dum Dum crossing.' },
        bike: { cost: 40, min: 35, rating: 3.0, subtitle: 'Two-wheeler (no airport access)', insight: 'Not ideal with luggage, and airport access rules restrict two-wheeler drop-offs.' },
        walk: { km: 9.2, min: 122, rating: 3.2, insight: 'Not practical with baggage; footpaths are inconsistent near the airport approach.' }
      },
      alerts: [
        alert('waterlogging', 'Near Dum Dum Crossing', 'Slow traffic and shallow water at the Dum Dum crossing. The Blue Line bypasses this stretch.', 'medium', 'Your metro route bypasses this delay'),
        alert('potholes', 'Airport feeder road', 'Patchy road surface on the last 1 km of the feeder route. Hold handrails and allow extra time.', 'low', 'Affects the 10 min airport feeder')
      ],
      map: {
        path: 'M 368 237 C 386 210 404 188 420 168 S 448 122 462 86',
        startDy: 26,
        endDy: -16,
        via: [{ x: 420, y: 168, label: 'Dum Dum · change', labelDy: -16, revDy: 26 }]
      }
    },

    {
      pair: ['park-street', 'saltlake'],
      mode: 'Bus + Metro',
      routeName: 'A.J.C. Bose Road bus + East-West Line',
      category: 'Road + Rail',
      rating: 4.2,
      tags: ['Fastest', 'Avoids E.M. Bypass traffic'],
      blurb: 'Bus to Sealdah then direct East-West Metro to Sector V',
      footnote: 'Buses every 6–8 min · East-West trains every 6–8 min · buffer for A.J.C. Bose Road traffic',
      routeTitle: 'Metro (East-West Line) + A.J.C. Bose Road bus',
      combinedInsight: 'The East-West Metro handles the long eastern stretch, skipping E.M. Bypass and Salt Lake road traffic.',
      legs: [
        leg('walk', 'Walk', 'Park Street', 'Park Street bus stop', 4, 0, 'South Park Street', 'A.J.C. Bose Road side',
          'Walk from Park Street to the A.J.C. Bose Road bus stop.',
          'Walk from the A.J.C. Bose Road bus stop back to Park Street.'),
        leg('bus', 'Bus · 12C', 'Park Street bus stop', 'Sealdah bus stand', 13, 12, 'A.J.C. Bose Road side', 'Main gate side',
          'Take a northbound bus up A.J.C. Bose Road and alight at Sealdah bus stand.',
          'Take a southbound bus down A.J.C. Bose Road and alight at Park Street bus stop.', { line: '12C / AC-12', short: '12C Bus' }),
        leg('walk', 'Walk', 'Sealdah bus stand', 'Sealdah Metro', 4, 0, 'Main gate side', 'East-West Metro entrance',
          'Follow the metro signs from the bus stand to the East-West Metro entrance.',
          'Exit the East-West Metro entrance and walk toward the Sealdah bus stand.'),
        leg('metro', 'Metro · East-West Line', 'Sealdah Metro', 'Salt Lake Sector V', 16, 15, 'Sector V-bound platform', 'Gate 1',
          'Board toward Salt Lake Sector V. Stay on through Salt Lake Stadium and Karunamoyee.',
          'Board toward Sealdah. The East-West Metro runs direct from Salt Lake Sector V to Sealdah.', { line: 'East-West Line', short: 'East-West Metro' }),
        leg('walk', 'Walk', 'Salt Lake Sector V', 'Sector V hub', 4, 0, 'Gate 1', 'College More',
          'Exit at Gate 1 and walk toward College More using the covered footpath.',
          'Walk from College More to Gate 1 under the covered footpath.')
      ],
      alternatives: [
        opt('Bus + East-West Metro', 4.2, 'amber', ['Fastest', 'Avoids E.M. Bypass traffic'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('bus', 'Bus · 12C', 13, 12, '12C Bus'),
          oleg('walk', 'Walk', 4, 0),
          oleg('metro', 'Metro · East-West Line', 16, 15, 'East-West Metro'),
          oleg('walk', 'Walk', 4, 0)
        ], 'A.J.C. Bose Road bus connects to the direct East-West Metro at Sealdah', 'positive'),
        opt('Bus / Auto via E.M. Bypass', 3.2, 'sage', ['Single seat'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('bus', 'Bus / Auto', 42, 22, 'Bus'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Cheaper, but E.M. Bypass traffic can add 15+ minutes in showers'),
        opt('Shared Auto + East-West Metro', 3.8, 'blue', ['Avoids bus stops'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('auto', 'Shared Auto', 16, 18, 'Shared Auto'),
          oleg('walk', 'Walk', 4, 0),
          oleg('metro', 'Metro · East-West Line', 16, 15, 'East-West Metro'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Shared autos may require a change at Park Circus during peak hours')
      ],
      compare: {
        car: { cost: 290, min: 38, rating: 3.0, insight: 'A.J.C. Bose Road and E.M. Bypass are the slow points; showers add 10–15 minutes.' },
        bike: { cost: 42, min: 34, rating: 3.0, insight: 'Fast outside peak hours, but wet flyovers and Sector V traffic need caution.' },
        walk: { km: 8.1, min: 112, rating: 2.8, insight: 'Long and exposed; combine with the East-West Metro for a practical trip.' }
      },
      alerts: [
        alert('waterlogging', 'A.J.C. Bose Road / Park Circus', 'Slow traffic and shallow water near Park Circus. Your bus leg may take about 5 minutes longer.', 'medium', 'Allow ~5 extra mins on the bus leg'),
        alert('potholes', 'Sector V Gate 1 approach', 'Minor potholes on the final walking stretch near College More. Use the covered footpath.', 'low', 'Take care on the final walk')
      ],
      map: {
        path: 'M 384 338 C 408 318 430 292 430 268 C 430 244 410 224 392 206 C 440 196 492 172 540 152 S 588 136 620 128',
        startDy: 27,
        endDy: -16,
        via: [
          { x: 430, y: 268, label: 'Park Circus', labelDy: -16 },
          { x: 392, y: 206, label: 'Sealdah · change', labelDy: -16 },
          { x: 540, y: 152, label: 'Salt Lake Stadium', labelDy: 26 }
        ]
      }
    },

    {
      pair: ['park-street', 'airport'],
      mode: 'Metro + Feeder',
      routeName: 'Blue Line + Airport feeder',
      category: 'Rail + Feeder',
      rating: 4.3,
      tags: ['Fastest', 'Avoids waterlogging'],
      blurb: 'Blue Line northbound to Dum Dum, then a short feeder to the terminal',
      footnote: 'Trains every 4–6 min · feeder every 10–12 min · add buffer time for security',
      routeTitle: 'Metro (Blue Line) + Airport feeder',
      combinedInsight: 'One direct Blue Line ride to Dum Dum plus a short feeder hop makes this the calmest airport run from Park Street.',
      legs: [
        leg('walk', 'Walk', 'Park Street', 'Park Street Metro', 3, 0, 'Park Street crossing', 'Gate 2',
          'Walk to Gate 2 of Park Street Metro from the Park Street crossing.',
          'Exit Gate 2 of Park Street Metro and continue to the Park Street crossing.'),
        leg('metro', 'Metro · Blue Line', 'Park Street Metro', 'Dum Dum Metro', 28, 20, 'Dum Dum / Dakshineswar-bound platform', 'Gate 3',
          'Take a northbound Blue Line train toward Dum Dum / Dakshineswar and alight at Dum Dum.',
          'Take a southbound Blue Line train toward Park Street and alight at Park Street Metro.', { line: 'Blue Line', short: 'Blue Line' }),
        leg('bus', 'Bus / Shared Auto', 'Dum Dum Metro', 'Airport Terminal 1', 10, 17, 'Gate 3 feeder stop', 'Terminal 1 kerbside',
          'Take the airport feeder bus or a shared auto to the Terminal 1 kerbside.',
          'Take the airport feeder bus or a shared auto from Terminal 1 to Dum Dum Metro Gate 3.', { line: 'Airport feeder', short: 'Airport feeder' }),
        leg('walk', 'Walk', 'Airport Terminal 1', 'Departures', 4, 0, 'Kerbside', 'Departure gates',
          'Enter through Gate 1 and follow signs to your airline departures counter.',
          'Exit the terminal through Gate 1 and follow signs to the airport feeder kerbside.')
      ],
      alternatives: [
        opt('Metro (Blue Line) + Airport Feeder', 4.3, 'amber', ['Fastest', 'Avoids waterlogging'], [
          oleg('walk', 'Walk', 3, 0),
          oleg('metro', 'Metro · Blue Line', 28, 20, 'Blue Line'),
          oleg('bus', 'Bus / Shared Auto', 10, 17, 'Airport feeder'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Single Blue Line ride to Dum Dum, then a short feeder to the terminal', 'positive', { revNote: 'Feeder from the terminal connects to the Blue Line at Dum Dum' }),
        opt('Bus + Suburban + Auto', 3.5, 'sage', ['Lowest transit fare'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('bus', 'Bus', 12, 12, 'Bus'),
          oleg('train', 'Suburban', 12, 5, 'Suburban'),
          oleg('auto', 'Shared Auto', 16, 18, 'Auto'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Surface transfers at Sealdah and Dum Dum can slow in showers'),
        opt('Bus / Auto via J.L. Nehru Road', 3.0, 'blue', ['Single seat'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('bus', 'Bus', 48, 25, 'Bus'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Direct but slow; Chowringhee and Dum Dum traffic add delays in showers')
      ],
      compare: {
        car: { cost: 350, min: 36, rating: 3.0, insight: 'Blue Line is steadier; road traffic on Chowringhee and near the airport adds 10+ minutes in showers.' },
        bike: { cost: 45, min: 38, rating: 2.9, subtitle: 'Two-wheeler (no airport access)', insight: 'Not practical with luggage, and two-wheeler drop-offs are restricted at the terminal.' },
        walk: { km: 9.8, min: 132, rating: 2.8, insight: 'Too long with baggage; the route is exposed to showers for most of the walk.' }
      },
      alerts: [
        alert('waterlogging', 'Dum Dum crossing', 'Slow traffic and shallow water at the Dum Dum crossing. Your Blue Line + feeder route bypasses most of this delay.', 'medium', 'Your Blue Line + feeder route bypasses most of this delay'),
        alert('potholes', 'Airport feeder road', 'Patchy road surface on the last 1 km of the feeder route. Hold handrails and allow extra time.', 'low', 'Affects the 10 min airport feeder')
      ],
      map: {
        path: 'M 384 338 C 372 306 362 272 368 237 C 374 208 404 192 420 168 C 434 136 448 112 462 86',
        startDy: 27,
        endDy: -16,
        via: [{ x: 420, y: 168, label: 'Dum Dum · change', labelDy: -16, revDy: 26 }]
      }
    },

    {
      pair: ['saltlake', 'airport'],
      mode: 'Bus / Auto',
      routeName: 'VIP Road airport bus',
      category: 'Road',
      rating: 3.9,
      tags: ['Fewest changes', 'Direct airport bus'],
      blurb: 'Direct airport bus along VIP Road with a short walk at both ends',
      footnote: 'Buses every 12–15 min · direct along VIP Road · allow extra time in showers',
      routeTitle: 'Bus / Auto (VIP Road)',
      combinedInsight: 'The direct VIP Road bus avoids a detour through central Kolkata and drops you at Terminal 1.',
      legs: [
        leg('walk', 'Walk', 'Salt Lake Sector V', 'College More bus stop', 5, 0, 'Gate 1', 'VIP Road side',
          'Exit at Gate 1 and walk to the College More bus stop on VIP Road.',
          'Walk from the College More bus stop on VIP Road to Salt Lake Sector V Gate 1.'),
        leg('bus', 'Bus', 'College More bus stop', 'Airport Terminal 1', 26, 22, 'VIP Road side', 'Terminal 1 kerbside',
          'Take the airport-bound bus along VIP Road and alight at Terminal 1 kerbside.',
          'Take the Sector V-bound bus from Terminal 1 kerbside and alight at College More.', { line: 'VIP Road airport bus', short: 'VIP Road bus' }),
        leg('walk', 'Walk', 'Airport Terminal 1', 'Departures', 4, 0, 'Kerbside', 'Departure gates',
          'Enter through Gate 1 and follow signs to your airline departures counter.',
          'Exit the terminal through Gate 1 and follow signs to the airport feeder kerbside.')
      ],
      alternatives: [
        opt('VIP Road Airport Bus', 3.9, 'amber', ['Fewest changes', 'Direct airport bus'], [
          oleg('walk', 'Walk', 5, 0),
          oleg('bus', 'Bus', 26, 22, 'VIP Road bus'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Direct bus with no city-centre detour', 'positive', { revNote: 'Direct bus to Sector V with no city-centre detour' }),
        opt('East-West Metro + Shared Auto', 3.6, 'sage', ['Avoids VIP Road traffic'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('metro', 'Metro · East-West Line', 8, 10, 'East-West Line'),
          oleg('auto', 'Shared Auto', 20, 20, 'Shared Auto'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Shared autos from Salt Lake Stadium may need a change near Kestopur'),
        opt('Bus + Auto via Kestopur', 3.2, 'blue', ['Faster during VIP Road jams'], [
          oleg('walk', 'Walk', 5, 0),
          oleg('bus', 'Bus', 18, 15, 'Bus'),
          oleg('auto', 'Shared Auto', 16, 15, 'Auto'),
          oleg('walk', 'Walk', 4, 0)
        ], 'Change of vehicle at Kestopur; wait times vary')
      ],
      compare: {
        car: { cost: 190, min: 26, rating: 3.2, insight: 'VIP Road is quick outside peak hours; showers and airport lane queues add time.' },
        bike: { cost: 28, min: 28, rating: 3.0, subtitle: 'Two-wheeler (no airport access)', insight: 'Short ride, but two-wheeler drop-offs are restricted at the terminal.' },
        walk: { km: 6.2, min: 86, rating: 3.0, insight: 'Flat-ish via Kestopur, but footpaths are patchy near the airport approach.' }
      },
      alerts: [
        alert('waterlogging', 'Kestopur / VIP Road junction', 'Slow traffic and shallow water near Kestopur. Your airport bus may run 5–8 minutes late.', 'medium', 'Your airport bus may run 5–8 min late'),
        alert('potholes', 'Airport feeder road', 'Patchy road surface on the last 1 km before Terminal 1. Hold handrails and allow extra time.', 'low', 'Take care on the final 1 km by road')
      ],
      map: {
        path: 'M 620 128 C 596 122 566 116 540 112 S 486 96 462 86',
        startDy: -16,
        endDy: -16,
        via: [{ x: 540, y: 112, label: 'VIP Road · Kestopur', labelDy: 26, revDy: 26 }]
      }
    }
    /* MORE_BLUEPRINTS */
  ];

  /* ---------- Build all 30 directed corridors ---------- */

  const CORRIDORS = {};
  const SUPPORTED_PAIRS = {};

  function buildFallbackBlueprint(fromId, toId) {
    const a = PLACES[fromId];
    const b = PLACES[toId];
    const dx = (b.map.x - a.map.x);
    const dy = (b.map.y - a.map.y);
    const distUnits = Math.hypot(dx, dy);
    const km = Math.max(2.5, Math.round((distUnits / 42) * 10) / 10);
    const baseMin = Math.max(14, Math.round(km * 3.8));
    const midX = Math.round((a.map.x + b.map.x) / 2);
    const midY = Math.round((a.map.y + b.map.y) / 2 - 18);

    return {
      pair: [fromId, toId],
      mode: 'Metro + Toto / Auto',
      category: 'Rail / Dedicated + Feeder',
      rating: 4.5,
      tags: ['Flood-resilient', 'Fastest corridor'],
      blurb: `Direct rail and feeder auto/toto connection between ${a.short} and ${b.short}`,
      footnote: 'Feeder autos and totos every 3–5 min · Metro avoids surface jams',
      routeTitle: `Metro + Toto (${a.short} → ${b.short})`,
      combinedInsight: `Using Metro or Suburban rail for the trunk leg and a Toto or Auto for the last mile saves time between ${a.short} and ${b.short}.`,
      legs: [
        leg('walk', 'Walk', a.name, `${a.short} Metro / Hub`, 4, 0, 'Main gate', 'Concourse',
          `Walk from ${a.name} to the nearest transit boarding point.`,
          `Walk from the boarding point back to ${a.name}.`),
        leg('metro', 'Metro · Corridor', `${a.short} Metro`, 'Central Interchange', Math.max(8, Math.round(baseMin * 0.48)), 15, 'Platform 1', 'Interchange',
          `Board the Metro toward Central Interchange.`,
          `Board the return Metro toward ${a.short}.`, { line: 'Metro Line', short: 'Metro' }),
        leg('toto', 'Toto · E-Rickshaw', 'Central Interchange', b.name, Math.max(6, Math.round(baseMin * 0.32)), 10, 'Stand B', b.short,
          `Take a shared Toto e-rickshaw from the station stand directly to ${b.name}.`,
          `Take a shared Toto e-rickshaw from ${b.name} back to the station stand.`, { line: 'Toto feeder', short: 'Toto' }),
        leg('walk', 'Walk', `${b.short} Drop`, b.name, 3, 0, 'Corner', 'Entrance',
          `Short 3-minute walk to ${b.name}.`,
          `Short 3-minute walk to the Toto stand.`)
      ],
      alternatives: [
        opt('Metro + Toto (Feeder)', 4.5, 'amber', ['Avoids waterlogging', 'Smooth last mile'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('metro', 'Metro · Corridor', Math.max(8, Math.round(baseMin * 0.48)), 15, 'Metro'),
          oleg('toto', 'Toto · E-Rickshaw', Math.max(6, Math.round(baseMin * 0.32)), 10, 'Toto'),
          oleg('walk', 'Walk', 3, 0)
        ], 'Dedicated rail corridor plus quick e-rickshaw feeder', 'positive'),
        opt('Bus + Shared Auto', 3.4, 'sage', ['Lowest fare'], [
          oleg('walk', 'Walk', 4, 0),
          oleg('bus', 'Bus · Direct', Math.round(baseMin * 0.85), 12, 'Bus'),
          oleg('auto', 'Shared Auto', 7, 10, 'Auto')
        ], 'Passes main arterial roads — allow +5 to 8 mins in showers', 'warning'),
        opt('Auto + Toto + Rickshaw (Local)', 3.6, 'blue', ['Door-to-door'], [
          oleg('auto', 'Shared Auto', Math.round(baseMin * 0.65), 15, 'Auto'),
          oleg('toto', 'Toto · E-Rickshaw', 8, 10, 'Toto'),
          oleg('rickshaw', 'Cycle Rickshaw', 5, 10, 'Rickshaw')
        ], 'Hyperlocal multi-hop connection through neighborhood streets', 'positive')
      ],
      compare: {
        car: { cost: Math.round(km * 28 + 45), min: Math.round(baseMin * 1.15), rating: 3.1, insight: `Direct cab takes ~${Math.round(baseMin * 1.15)} min depending on junction traffic.` },
        bike: { cost: Math.round(km * 5 + 4), min: Math.round(baseMin * 0.85), rating: 3.4, insight: 'Two-wheeler weaves past slow junctions; watch for wet tarmac.' },
        walk: { km: km, min: Math.round(km * 13), rating: 3.2, insight: 'Viable only for short segments; footpaths vary along main roads.' }
      },
      alerts: [
        alert('waterlogging', `${b.short} approach`, `Shallow surface water reported near ${b.short}. Metro bypasses surface congestion.`, 'medium', 'Metro avoids surface road delay'),
        alert('potholes', `${a.short} feeder stretch`, `Minor uneven patches near ${a.short} stand. Allow 2–3 mins buffer.`, 'low', 'Minor slowdown for autos and totos')
      ],
      map: {
        path: `M ${a.map.x} ${a.map.y} Q ${midX} ${midY} ${b.map.x} ${b.map.y}`,
        startDy: a.labelDy || -16,
        endDy: b.labelDy || -16,
        via: [{ x: midX, y: midY, label: 'Interchange', labelDy: 24, revDy: 24 }]
      }
    };
  }

  PLACE_ORDER.forEach(function (fromId) {
    PLACE_ORDER.forEach(function (toId) {
      if (fromId === toId) return;
      let blueprint = BLUEPRINTS.find(function (item) {
        return (item.pair[0] === fromId && item.pair[1] === toId) ||
          (item.pair[0] === toId && item.pair[1] === fromId);
      });
      if (!blueprint) {
        blueprint = buildFallbackBlueprint(fromId, toId);
      }
      const corridorId = fromId + '-' + toId;
      CORRIDORS[corridorId] = buildCorridor(fromId, toId, blueprint);
      SUPPORTED_PAIRS[fromId + '|' + toId] = corridorId;
    });
  });

  const CORRIDOR_ALIASES = {
    'howrah-park': 'howrah-park-street'
  };

  const DEMO_DATA = {
    places: PLACES,
    placeOrder: PLACE_ORDER,
    corridors: CORRIDORS,
    supportedPairs: SUPPORTED_PAIRS,
    corridorAliases: CORRIDOR_ALIASES,
    weather: WEATHER
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = DEMO_DATA;
  }
  root.DEMO_DATA = DEMO_DATA;
})(typeof window !== 'undefined' ? window : globalThis);
