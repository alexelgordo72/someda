const puntuarEquipoParaEscenario = (equipo, contexto, historialEquipo = {}) => {
    const tipo = String(equipo.tipo || '').toLowerCase();
    const altura = Number(contexto.altura_metros || 0);
    const frentes = Number(contexto.frentes_activos || 1);
    const modo = String(contexto.codigo_escenario || 'balanceado');

    let score = 50;
    let motivo = 'Equipo del catálogo general de Someda';

    if (tipo.includes('telesc')) {
        if (altura >= 14) {
            score += 40;
            motivo = `Alto alcance/altura (${altura} m) — ideal para zonas elevadas o de difícil acceso`;
        } else if (altura >= 8) {
            score += 22;
            motivo = `Buen alcance para trabajos en altura (${altura} m)`;
        } else {
            score -= 10;
            motivo = 'Alcance superior al requerido para baja altura';
        }
    } else if (tipo.includes('articulad')) {
        if (altura >= 10) {
            score += 36;
            motivo = `Articulación ideal para sortear obstáculos y operar en altura (${altura} m)`;
        } else if (altura > 0) {
            score += 26;
            motivo = `Versátil para acceso en altura moderada (${altura} m)`;
        } else {
            score += 10;
            motivo = 'Soporte de elevación para adecuaciones puntuales';
        }
    } else if (tipo.includes('tijera')) {
        if (altura > 0 && altura < 12) {
            score += 38;
            motivo = `Plataforma vertical estable para altura media (${altura} m) y trabajo en plano`;
        } else if (altura >= 12) {
            score += 12;
            motivo = 'Plataforma vertical para tramos compatibles de altura';
        } else {
            score += 20;
            motivo = 'Plataforma estable para trabajos en nivel/baja altura';
        }
    } else if (tipo.includes('veh') || tipo.includes('camion') || tipo.includes('van')) {
        if (frentes >= 2 || modo === 'rapido') {
            score += 32;
            motivo = `Apoyo de movilidad/logística entre frentes (${frentes} frente(s))`;
        } else {
            score += 15;
            motivo = 'Apoyo logístico y traslado de insumos/cuadrilla';
        }
    }

    const usosPrevios = Number(historialEquipo.veces_usado || 0);
    const tasaAdecuado = historialEquipo.tasa_adecuado != null ? Number(historialEquipo.tasa_adecuado) : null;

    if (usosPrevios > 0) {
        score += Math.min(15, usosPrevios * 3);
        if (tasaAdecuado !== null) {
            score += Math.round((tasaAdecuado - 0.5) * 20);
        }
    }

    return {
        id: equipo.id,
        tipo: equipo.tipo,
        marca: equipo.marca || '',
        modelo: equipo.modelo || '',
        placa: equipo.placa || '',
        score,
        motivo,
        historial: {
            veces_usado: usosPrevios,
            horas_acumuladas: Number(historialEquipo.horas_acumuladas || 0),
            tasa_adecuado_pct: tasaAdecuado !== null ? Math.round(tasaAdecuado * 100) : null
        }
    };
};

const construirEscenarios = (payload = {}, catalogos = {}) => {
    const titulo = String(payload.titulo || 'Proyecto de mantenimiento / adecuación').trim();
    const tipoTrabajo = String(payload.tipo_trabajo || 'mantenimiento_general').trim().toLowerCase();
    const tipoSimulacion = payload.tipo_simulacion === 'proyeccion_futura'
        ? 'proyeccion_futura'
        : 'proyecto_puntual';
    const clienteNombre = String(payload.cliente_nombre || 'Cliente Someda').trim();

    const alturaMetros = Math.max(0, Number(payload.altura_metros ?? 0) || 0);
    const areaM2 = Math.max(1, Number(payload.area_m2 ?? 100) || 100);
    const frentesActivos = Math.max(1, Number(payload.frentes_activos ?? 1) || 1);
    const diasObjetivo = Math.max(1, Number(payload.dias_objetivo ?? 5) || 5);

    const equiposCatalogo = Array.isArray(catalogos.equipos) ? catalogos.equipos : [];
    const historialEquiposMap = catalogos.historialEquiposMap || {};
    const factorAprendizaje = catalogos.factorAprendizaje || {
        muestras_similares: 0,
        muestras_totales: 0,
        multiplicador_dias: 1,
        multiplicador_hh: 1,
        multiplicador_costo: 1,
        fuente: 'reglas_base'
    };

    const equiposDisponibles = equiposCatalogo.length > 0
        ? equiposCatalogo.length
        : Math.max(0, Number(payload.equipos_disponibles ?? 2) || 0);
    const herramientasDisponibles = Math.max(0, Number(payload.herramientas_disponibles ?? 3) || 0);
    const personalDisponible = Math.max(1, Number(payload.personal_disponible ?? 3) || 1);
    const tarifaHoraHombre = Math.max(1000, Number(payload.tarifa_hora_hombre ?? 28000) || 28000);
    const costoDiaEquipoEspecial = Math.max(0, Number(payload.costo_dia_equipo_especial ?? 450000) || 0);

    const requiereAlturaCritica = alturaMetros >= 12;
    const factorAltura = alturaMetros > 0
        ? 1 + Math.min(0.85, (alturaMetros / 20) * (requiereAlturaCritica ? 0.45 : 0.2))
        : 1;

    const factorCargaFutura = tipoSimulacion === 'proyeccion_futura'
        ? 1 + (frentesActivos - 1) * 0.22
        : 1 + (frentesActivos - 1) * 0.12;

    const rendimientoBaseM2Hora = 18;
    const horasHombreBase = Math.max(
        8,
        Math.round(((areaM2 / rendimientoBaseM2Hora) * factorAltura * factorCargaFutura * factorAprendizaje.multiplicador_hh) * 10) / 10
    );

    const escasezEquipos = equiposDisponibles < (requiereAlturaCritica ? 2 : 1);
    const escasezPersonal = personalDisponible < (requiereAlturaCritica ? 3 : 2);

    const sugerirEquipos = (codigoEscenario, limite = 3) => {
        if (!equiposCatalogo.length) return [];
        const rank = equiposCatalogo
            .map((eq) => puntuarEquipoParaEscenario(eq, {
                altura_metros: alturaMetros,
                frentes_activos: frentesActivos,
                tipo_trabajo: tipoTrabajo,
                codigo_escenario: codigoEscenario
            }, historialEquiposMap[eq.id]))
            .sort((a, b) => b.score - a.score);

        // Garantizar diversidad de tipo cuando haya suficientes equipos
        const seleccionados = [];
        const tiposVistos = new Set();
        for (const item of rank) {
            if (seleccionados.length >= limite) break;
            if (!tiposVistos.has(item.tipo) || rank.length <= limite) {
                seleccionados.push(item);
                tiposVistos.add(item.tipo);
            }
        }
        for (const item of rank) {
            if (seleccionados.length >= limite) break;
            if (!seleccionados.some((s) => s.id === item.id)) {
                seleccionados.push(item);
            }
        }
        return seleccionados;
    };

    const personalRapido = Math.max(personalDisponible, requiereAlturaCritica ? 4 : 3);
    const horasDiaRapido = 9;
    const diasRapidoBase = Math.max(
        1,
        Math.min(diasObjetivo, Math.ceil(horasHombreBase / (personalRapido * horasDiaRapido * 0.85)))
    );
    const diasRapido = Math.max(1, Math.round(diasRapidoBase * factorAprendizaje.multiplicador_dias));
    const hhRapido = Math.round(horasHombreBase * 1.12 * 10) / 10;
    const costoRapido = Math.round(
        (hhRapido * tarifaHoraHombre +
        diasRapido * (costoDiaEquipoEspecial > 0 ? costoDiaEquipoEspecial * 1.25 : 420000)) *
        factorAprendizaje.multiplicador_costo
    );

    const personalBalanceado = Math.max(2, Math.min(Math.max(personalDisponible, 3), 4));
    const horasDiaBalanceado = 8;
    const diasBalanceadoBase = Math.max(
        diasRapido,
        Math.ceil(horasHombreBase / (personalBalanceado * horasDiaBalanceado * 0.75))
    );
    const diasBalanceado = Math.max(diasRapido, Math.round(diasBalanceadoBase * factorAprendizaje.multiplicador_dias));
    const hhBalanceado = Math.round(horasHombreBase * 10) / 10;
    const costoBalanceado = Math.round(
        (hhBalanceado * tarifaHoraHombre +
        diasBalanceado * (costoDiaEquipoEspecial > 0 ? costoDiaEquipoEspecial : 240000)) *
        factorAprendizaje.multiplicador_costo
    );

    const personalEconomico = Math.max(1, Math.min(personalDisponible, 2));
    const horasDiaEconomico = 8;
    const diasEconomicoBase = Math.max(
        diasBalanceado + 1,
        Math.ceil((horasHombreBase * 1.15) / (personalEconomico * horasDiaEconomico * 0.65))
    );
    const diasEconomico = Math.max(diasBalanceado + 1, Math.round(diasEconomicoBase * factorAprendizaje.multiplicador_dias));
    const hhEconomico = Math.round(horasHombreBase * 1.15 * 10) / 10;
    const costoEconomico = Math.round(
        (hhEconomico * tarifaHoraHombre +
        diasEconomico * (costoDiaEquipoEspecial > 0 ? costoDiaEquipoEspecial * 0.45 : 95000)) *
        factorAprendizaje.multiplicador_costo
    );

    const notaAltura = alturaMetros > 0
        ? `Altura declarada: ${alturaMetros} m${requiereAlturaCritica ? ' (requiere protocolo/certificación de trabajo seguro en alturas, líneas de vida y equipo de elevación/andamio adecuado)' : ''}.`
        : 'Sin requerimiento de altura elevada.';

    const eqRapido = sugerirEquipos('rapido', 3);
    const eqBalanceado = sugerirEquipos('balanceado', 3);
    const eqEconomico = sugerirEquipos('economico', 2);

    const escenarios = [
        {
            codigo: 'rapido',
            nombre: 'Escenario 1: Máxima Velocidad (Menor Plazo)',
            recomendado: false,
            dias_estimados: diasRapido,
            horas_hombre_estimadas: hhRapido,
            costo_estimado: costoRapido,
            equipos_sugeridos: eqRapido,
            uso_equipos: {
                resumen: eqRapido.length
                    ? `Sugeridos por idoneidad del escenario: ${eqRapido.map((e) => `${e.tipo} (${e.marca || e.id})`).join(', ')}.`
                    : (requiereAlturaCritica
                        ? `Brazo articulado/manlift o torre de ${alturaMetros} m con refuerzo/apoyo operativo (${equiposDisponibles} en catálogo).`
                        : `Uso intensivo de equipos del catálogo (${equiposDisponibles} en catálogo).`),
                requiere_apoyo_o_alquiler: escasezEquipos
            },
            uso_herramientas: {
                resumen: `Despliegue simultáneo de sets completos de herramientas (${herramientasDisponibles} disponibles) y reposición anticipada de consumibles.`,
                stock_suficiente: herramientasDisponibles >= 2
            },
            uso_personal: {
                cantidad_tecnicos: personalRapido,
                perfil: requiereAlturaCritica
                    ? 'Técnicos certificados en alturas + supervisor SST / coordinador'
                    : 'Cuadrilla ampliada de ejecución',
                carga_estimada: escasezPersonal ? 'Alta (requiere refuerzo/horas extra)' : 'Moderada-Alta'
            },
            riesgos: [
                escasezEquipos ? 'Cantidad ajustada de equipos en catálogo para el plazo corto.' : 'Coordinación estrecha de turnos y accesos.',
                requiereAlturaCritica ? 'Exposición en altura: validar permisos de trabajo, vientos y anclajes.' : 'Control de tiempos de secado o preparación.'
            ],
            propuesta_cliente: `Para "${titulo}" (${clienteNombre}), este escenario entrega en aprox. ${diasRapido} día(s) con ${personalRapido} técnico(s) y ${hhRapido} h-h estimadas. ${notaAltura}`
        },
        {
            codigo: 'balanceado',
            nombre: 'Escenario 2: Balance Óptimo (Recomendado)',
            recomendado: true,
            dias_estimados: diasBalanceado,
            horas_hombre_estimadas: hhBalanceado,
            costo_estimado: costoBalanceado,
            equipos_sugeridos: eqBalanceado,
            uso_equipos: {
                resumen: eqBalanceado.length
                    ? `Sugeridos por idoneidad del escenario: ${eqBalanceado.map((e) => `${e.tipo} (${e.marca || e.id})`).join(', ')}.`
                    : (requiereAlturaCritica
                        ? `Combinación equilibrada de equipo de elevación/andamio para ${alturaMetros} m y equipos propios (${equiposDisponibles} en catálogo).`
                        : `Aprovechamiento equilibrado de equipos del catálogo (${equiposDisponibles}) sin bloquear otras rutas.`),
                requiere_apoyo_o_alquiler: false
            },
            uso_herramientas: {
                resumen: `Uso ordenado de herramientas disponibles (${herramientasDisponibles}) y programación escalonada de materiales/repuestos.`,
                stock_suficiente: herramientasDisponibles >= 1
            },
            uso_personal: {
                cantidad_tecnicos: personalBalanceado,
                perfil: requiereAlturaCritica
                    ? 'Técnicos habilitados para altura con rotación controlada'
                    : 'Cuadrilla estándar con respaldo operativo',
                carga_estimada: 'Equilibrada (sostenible para operación)'
            },
            riesgos: [
                'Variaciones climáticas o de acceso en sitio que puedan ajustar el cronograma en ±1 día.',
                requiereAlturaCritica ? 'Mantener inspección diaria de EPP y zonas de seguridad perimetral.' : 'Seguimiento estándar de avance por jornada.'
            ],
            propuesta_cliente: `Opción recomendada para "${titulo}" (${clienteNombre}): estima ${diasBalanceado} día(s) y ${hhBalanceado} h-h con ${personalBalanceado} técnico(s), equilibrando plazo, idoneidad de equipos y costo. ${notaAltura}`
        },
        {
            codigo: 'economico',
            nombre: 'Escenario 3: Menor Costo / Máximo Aprovechamiento Interno',
            recomendado: false,
            dias_estimados: diasEconomico,
            horas_hombre_estimadas: hhEconomico,
            costo_estimado: costoEconomico,
            equipos_sugeridos: eqEconomico,
            uso_equipos: {
                resumen: eqEconomico.length
                    ? `Sugeridos por idoneidad del escenario: ${eqEconomico.map((e) => `${e.tipo} (${e.marca || e.id})`).join(', ')}.`
                    : `Prioriza al máximo los equipos del catálogo (${equiposDisponibles}) y herramientas (${herramientasDisponibles}) evitando alquileres costosos.`,
                requiere_apoyo_o_alquiler: false
            },
            uso_herramientas: {
                resumen: 'Reutilización y programación por fases de las herramientas existentes.',
                stock_suficiente: herramientasDisponibles >= 1
            },
            uso_personal: {
                cantidad_tecnicos: personalEconomico,
                perfil: requiereAlturaCritica
                    ? 'Núcleo reducido certificado en alturas en jornadas programadas'
                    : 'Cuadrilla base interna',
                carga_estimada: 'Baja en cantidad de personas, mayor extensión en días'
            },
            riesgos: [
                `Mayor duración estimada (${diasEconomico} día(s)); no recomendado si el cliente exige entrega inmediata.`,
                'Mayor sensibilidad a ausencias o reasignación urgente del personal base.'
            ],
            propuesta_cliente: `Alternativa de menor costo directo para "${titulo}" (${clienteNombre}): estima ${diasEconomico} día(s) y ${hhEconomico} h-h con ${personalEconomico} técnico(s), maximizando el catálogo interno. ${notaAltura}`
        }
    ];

    return {
        titulo,
        tipo_trabajo: tipoTrabajo,
        tipo_simulacion: tipoSimulacion,
        cliente_nombre: clienteNombre,
        altura_metros: alturaMetros,
        area_m2: areaM2,
        frentes_activos: frentesActivos,
        dias_objetivo: diasObjetivo,
        escenario_recomendado: 'balanceado',
        aprendizaje: factorAprendizaje,
        escenarios
    };
};

const obtenerContextoDatos = async (pool, payload = {}) => {
    const contexto = {
        equipos: [],
        historialEquiposMap: {},
        factorAprendizaje: {
            muestras_similares: 0,
            muestras_totales: 0,
            multiplicador_dias: 1,
            multiplicador_hh: 1,
            multiplicador_costo: 1,
            fuente: 'reglas_base'
        }
    };
    if (!pool) return contexto;

    try {
        const { rows: eqRows } = await pool.query(
            `SELECT id, tipo, marca, modelo, placa, estado, horometro_actual
             FROM equipos
             ORDER BY id`
        );
        contexto.equipos = eqRows || [];
    } catch (e) {
        console.warn('[simulaciones] No se pudo consultar equipos:', e.message);
    }

    try {
        const { rows: histEq } = await pool.query(
            `SELECT equipo_id,
                    COUNT(*)::int AS veces_usado,
                    COALESCE(SUM(horas_uso_reales), 0)::numeric(10,2) AS horas_acumuladas,
                    AVG(CASE WHEN adecuado THEN 1.0 ELSE 0.0 END)::numeric(4,2) AS tasa_adecuado
             FROM experiencia_equipos_detalle
             GROUP BY equipo_id`
        );
        for (const r of histEq || []) {
            contexto.historialEquiposMap[r.equipo_id] = r;
        }

        const altura = Number(payload.altura_metros ?? 0) || 0;
        const { rows: expRows } = await pool.query(
            `SELECT dias_estimados, dias_reales, hh_estimadas, hh_reales,
                    costo_estimado, costo_real, altura_metros, exito_score
             FROM experiencias_proyectos
             ORDER BY id DESC
             LIMIT 100`
        );

        const similares = (expRows || []).filter((r) => {
            const rAlt = Number(r.altura_metros || 0);
            if (altura >= 12) return rAlt >= 10;
            if (altura > 0) return rAlt > 0 && rAlt < 12;
            return rAlt === 0;
        });

        const base = similares.length >= 3 ? similares : (expRows || []);
        const calcRatio = (realKey, estKey) => {
            const validos = base.filter((x) => Number(x[estKey]) > 0 && Number(x[realKey]) > 0);
            if (!validos.length) return 1;
            const avg = validos.reduce((acc, item) => acc + (Number(item[realKey]) / Number(item[estKey])), 0) / validos.length;
            // Suavizado conservador entre 0.75 y 1.45
            return Math.min(1.45, Math.max(0.75, Math.round(avg * 100) / 100));
        };

        if (base.length > 0) {
            contexto.factorAprendizaje = {
                muestras_similares: similares.length,
                muestras_totales: expRows.length,
                multiplicador_dias: calcRatio('dias_reales', 'dias_estimados'),
                multiplicador_hh: calcRatio('hh_reales', 'hh_estimadas'),
                multiplicador_costo: calcRatio('costo_real', 'costo_estimado'),
                fuente: similares.length >= 3 ? 'historial_similar' : 'historial_global_suavizado'
            };
        }
    } catch (e) {
        console.warn('[simulaciones] Tablas de experiencia aún sin datos o no disponibles:', e.message);
    }

    return contexto;
};

const crearSimulacionController = (pool) => {
    const calcular = async (req, res) => {
        try {
            const payload = req.body || {};
            const contexto = await obtenerContextoDatos(pool, payload);
            const resultado = construirEscenarios(payload, contexto);
            const guardar = payload?.guardar !== false;
            let registroGuardado = null;

            if (guardar && pool) {
                const { rows } = await pool.query(
                    `INSERT INTO simulaciones_escenarios (
                        titulo, tipo_simulacion, cliente_nombre, altura_metros,
                        area_m2, frentes_activos, dias_objetivo, fecha_estimada,
                        parametros_entrada, escenarios_generados, escenario_recomendado, creado_por
                    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11,$12)
                    RETURNING *`,
                    [
                        resultado.titulo,
                        resultado.tipo_simulacion,
                        resultado.cliente_nombre,
                        resultado.altura_metros,
                        resultado.area_m2,
                        resultado.frentes_activos,
                        resultado.dias_objetivo,
                        payload?.fecha_estimada || null,
                        JSON.stringify(payload),
                        JSON.stringify(resultado.escenarios),
                        resultado.escenario_recomendado,
                        payload?.creado_por || 'sistema_mantex'
                    ]
                );
                registroGuardado = rows[0] || null;
            }

            return res.json({
                ok: true,
                simulacion: resultado,
                guardado: registroGuardado
            });
        } catch (err) {
            console.error('Error en simulacionesController.calcular:', err);
            return res.status(500).json({ ok: false, error: 'Error al calcular los escenarios de simulación' });
        }
    };

    const listar = async (req, res) => {
        try {
            if (!pool) {
                return res.json({ ok: true, simulaciones: [] });
            }
            const { rows } = await pool.query(
                `SELECT id, titulo, tipo_simulacion, cliente_nombre, altura_metros,
                        area_m2, frentes_activos, dias_objetivo, fecha_estimada,
                        escenario_recomendado, creado_por, creado_en
                 FROM simulaciones_escenarios
                 ORDER BY id DESC
                 LIMIT 30`
            );
            return res.json({ ok: true, simulaciones: rows });
        } catch (err) {
            console.error('Error en simulacionesController.listar:', err);
            return res.status(500).json({ ok: false, error: 'Error al consultar historial de simulaciones' });
        }
    };

    const registrarExperiencia = async (req, res) => {
        try {
            if (!pool) {
                return res.status(500).json({ ok: false, error: 'Conexión a BD no disponible' });
            }
            const b = req.body || {};
            if (!b.titulo || b.dias_reales == null || b.hh_reales == null) {
                return res.status(400).json({
                    ok: false,
                    error: 'Se requieren titulo, dias_reales y hh_reales para registrar la experiencia'
                });
            }

            const { rows } = await pool.query(
                `INSERT INTO experiencias_proyectos (
                    simulacion_id, proyecto_id, titulo, tipo_trabajo, altura_metros,
                    area_m2, frentes_activos, escenario_elegido,
                    dias_estimados, hh_estimadas, costo_estimado,
                    dias_reales, hh_reales, costo_real, personal_real,
                    exito_score, incidencias, lecciones_aprendidas, creado_por, fecha_cierre
                ) VALUES (
                    $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20
                ) RETURNING *`,
                [
                    b.simulacion_id || null,
                    b.proyecto_id || null,
                    String(b.titulo).trim(),
                    String(b.tipo_trabajo || 'mantenimiento_general').trim().toLowerCase(),
                    Number(b.altura_metros ?? 0) || 0,
                    Number(b.area_m2 ?? 1) || 1,
                    Number(b.frentes_activos ?? 1) || 1,
                    String(b.escenario_elegido || 'balanceado'),
                    b.dias_estimados != null ? Number(b.dias_estimados) : null,
                    b.hh_estimadas != null ? Number(b.hh_estimadas) : null,
                    b.costo_estimado != null ? Number(b.costo_estimado) : null,
                    Number(b.dias_reales),
                    Number(b.hh_reales),
                    b.costo_real != null ? Number(b.costo_real) : null,
                    b.personal_real != null ? Number(b.personal_real) : null,
                    Math.min(5, Math.max(1, Number(b.exito_score ?? 4) || 4)),
                    b.incidencias || null,
                    b.lecciones_aprendidas || null,
                    b.creado_por || 'sistema_mantex',
                    b.fecha_cierre || null
                ]
            );

            const experiencia = rows[0];
            const equiposUsados = Array.isArray(b.equipos_usados) ? b.equipos_usados : [];
            for (const eq of equiposUsados) {
                if (!eq || !eq.equipo_id) continue;
                await pool.query(
                    `INSERT INTO experiencia_equipos_detalle (
                        experiencia_id, equipo_id, horas_uso_reales, adecuado, observaciones
                    ) VALUES ($1, $2, $3, $4, $5)`,
                    [
                        experiencia.id,
                        Number(eq.equipo_id),
                        Number(eq.horas_uso_reales ?? 0) || 0,
                        eq.adecuado !== false,
                        eq.observaciones || null
                    ]
                );
            }

            return res.status(201).json({ ok: true, experiencia });
        } catch (err) {
            console.error('Error en simulacionesController.registrarExperiencia:', err);
            return res.status(500).json({ ok: false, error: 'Error al registrar la experiencia del proyecto' });
        }
    };

    const listarExperiencias = async (req, res) => {
        try {
            if (!pool) {
                return res.json({ ok: true, experiencias: [] });
            }
            const { rows } = await pool.query(
                `SELECT e.*,
                        COALESCE(
                            json_agg(
                                json_build_object(
                                    'equipo_id', d.equipo_id,
                                    'horas_uso_reales', d.horas_uso_reales,
                                    'adecuado', d.adecuado,
                                    'observaciones', d.observaciones
                                )
                            ) FILTER (WHERE d.id IS NOT NULL),
                            '[]'::json
                        ) AS equipos_detalle
                 FROM experiencias_proyectos e
                 LEFT JOIN experiencia_equipos_detalle d ON d.experiencia_id = e.id
                 GROUP BY e.id
                 ORDER BY e.id DESC
                 LIMIT 50`
            );
            return res.json({ ok: true, experiencias: rows });
        } catch (err) {
            console.error('Error en simulacionesController.listarExperiencias:', err);
            return res.status(500).json({ ok: false, error: 'Error al consultar experiencias' });
        }
    };

    return { calcular, listar, registrarExperiencia, listarExperiencias };
};

module.exports = { construirEscenarios, crearSimulacionController };
