const construirEscenarios = (payload = {}) => {
    const titulo = String(payload.titulo || 'Proyecto de mantenimiento / adecuación').trim();
    const tipoSimulacion = payload.tipo_simulacion === 'proyeccion_futura'
        ? 'proyeccion_futura'
        : 'proyecto_puntual';
    const clienteNombre = String(payload.cliente_nombre || 'Cliente Someda').trim();

    const alturaMetros = Math.max(0, Number(payload.altura_metros ?? 0) || 0);
    const areaM2 = Math.max(1, Number(payload.area_m2 ?? 100) || 100);
    const frentesActivos = Math.max(1, Number(payload.frentes_activos ?? 1) || 1);
    const diasObjetivo = Math.max(1, Number(payload.dias_objetivo ?? 5) || 5);

    const equiposDisponibles = Math.max(0, Number(payload.equipos_disponibles ?? 2) || 0);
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
        Math.round(((areaM2 / rendimientoBaseM2Hora) * factorAltura * factorCargaFutura) * 10) / 10
    );

    const escasezEquipos = equiposDisponibles < (requiereAlturaCritica ? 2 : 1);
    const escasezPersonal = personalDisponible < (requiereAlturaCritica ? 3 : 2);

    const personalRapido = Math.max(personalDisponible, requiereAlturaCritica ? 4 : 3);
    const horasDiaRapido = 9;
    const diasRapido = Math.max(
        1,
        Math.min(diasObjetivo, Math.ceil(horasHombreBase / (personalRapido * horasDiaRapido * 0.85)))
    );
    const hhRapido = Math.round(horasHombreBase * 1.12 * 10) / 10;
    const costoRapido = Math.round(
        hhRapido * tarifaHoraHombre +
        diasRapido * (costoDiaEquipoEspecial > 0 ? costoDiaEquipoEspecial * 1.25 : 420000)
    );

    const personalBalanceado = Math.max(2, Math.min(Math.max(personalDisponible, 3), 4));
    const horasDiaBalanceado = 8;
    const diasBalanceado = Math.max(
        diasRapido,
        Math.ceil(horasHombreBase / (personalBalanceado * horasDiaBalanceado * 0.75))
    );
    const hhBalanceado = Math.round(horasHombreBase * 10) / 10;
    const costoBalanceado = Math.round(
        hhBalanceado * tarifaHoraHombre +
        diasBalanceado * (costoDiaEquipoEspecial > 0 ? costoDiaEquipoEspecial : 240000)
    );

    const personalEconomico = Math.max(1, Math.min(personalDisponible, 2));
    const horasDiaEconomico = 8;
    const diasEconomico = Math.max(
        diasBalanceado + 1,
        Math.ceil((horasHombreBase * 1.15) / (personalEconomico * horasDiaEconomico * 0.65))
    );
    const hhEconomico = Math.round(horasHombreBase * 1.15 * 10) / 10;
    const costoEconomico = Math.round(
        hhEconomico * tarifaHoraHombre +
        diasEconomico * (costoDiaEquipoEspecial > 0 ? costoDiaEquipoEspecial * 0.45 : 95000)
    );

    const notaAltura = alturaMetros > 0
        ? `Altura declarada: ${alturaMetros} m${requiereAlturaCritica ? ' (requiere protocolo/certificación de trabajo seguro en alturas, líneas de vida y equipo de elevación/andamio adecuado)' : ''}.`
        : 'Sin requerimiento de altura elevada.';

    const escenarios = [
        {
            codigo: 'rapido',
            nombre: 'Escenario 1: Máxima Velocidad (Menor Plazo)',
            recomendado: false,
            dias_estimados: diasRapido,
            horas_hombre_estimadas: hhRapido,
            costo_estimado: costoRapido,
            uso_equipos: {
                resumen: requiereAlturaCritica
                    ? `Brazo articulado/manlift o torre de ${alturaMetros} m con refuerzo/apoyo operativo (${equiposDisponibles} disponibles en base).`
                    : `Uso intensivo de equipos asignados (${equiposDisponibles} disponibles en base).`,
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
                escasezEquipos ? 'Disponibilidad ajustada de equipo propio para el plazo corto.' : 'Coordinación estrecha de turnos y accesos.',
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
            uso_equipos: {
                resumen: requiereAlturaCritica
                    ? `Combinación equilibrada de equipo de elevación/andamio para ${alturaMetros} m y equipos propios (${equiposDisponibles} disponibles).`
                    : `Aprovechamiento equilibrado de equipos disponibles (${equiposDisponibles}) sin bloquear otras rutas.`,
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
            propuesta_cliente: `Opción recomendada para "${titulo}" (${clienteNombre}): estima ${diasBalanceado} día(s) y ${hhBalanceado} h-h con ${personalBalanceado} técnico(s), equilibrando plazo, disponibilidad de recursos y costo. ${notaAltura}`
        },
        {
            codigo: 'economico',
            nombre: 'Escenario 3: Menor Costo / Máximo Aprovechamiento Interno',
            recomendado: false,
            dias_estimados: diasEconomico,
            horas_hombre_estimadas: hhEconomico,
            costo_estimado: costoEconomico,
            uso_equipos: {
                resumen: `Prioriza al máximo los equipos y andamios/herramientas ya disponibles (${equiposDisponibles} equipos / ${herramientasDisponibles} herramientas) evitando alquileres costosos.`,
                requiere_apoyo_o_alquiler: false
            },
            uso_herramientas: {
                resumen: 'Reutilización y programación por fases de las herramientas existentes según disponibilidad.',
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
            propuesta_cliente: `Alternativa de menor costo directo para "${titulo}" (${clienteNombre}): estima ${diasEconomico} día(s) y ${hhEconomico} h-h con ${personalEconomico} técnico(s), maximizando recursos internos existentes. ${notaAltura}`
        }
    ];

    return {
        titulo,
        tipo_simulacion: tipoSimulacion,
        cliente_nombre: clienteNombre,
        altura_metros: alturaMetros,
        area_m2: areaM2,
        frentes_activos: frentesActivos,
        dias_objetivo: diasObjetivo,
        escenario_recomendado: 'balanceado',
        escenarios
    };
};

const crearSimulacionController = (pool) => {
    const calcular = async (req, res) => {
        try {
            const resultado = construirEscenarios(req.body || {});
            const guardar = req.body?.guardar !== false;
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
                        req.body?.fecha_estimada || null,
                        JSON.stringify(req.body || {}),
                        JSON.stringify(resultado.escenarios),
                        resultado.escenario_recomendado,
                        req.body?.creado_por || 'sistema_mantex'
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

    return { calcular, listar };
};

module.exports = { construirEscenarios, crearSimulacionController };
