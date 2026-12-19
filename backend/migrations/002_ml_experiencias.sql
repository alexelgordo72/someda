-- Capa de experiencias y aprendizaje para el Simulador de Escenarios (Mantex)

CREATE TABLE IF NOT EXISTS public.experiencias_proyectos (
    id SERIAL PRIMARY KEY,
    simulacion_id INTEGER REFERENCES public.simulaciones_escenarios(id) ON DELETE SET NULL,
    proyecto_id INTEGER REFERENCES public.proyectos(id) ON DELETE SET NULL,
    titulo VARCHAR(200) NOT NULL,
    tipo_trabajo VARCHAR(80) NOT NULL DEFAULT 'general',
    altura_metros NUMERIC(6,2) NOT NULL DEFAULT 0,
    area_m2 NUMERIC(10,2) NOT NULL DEFAULT 1,
    frentes_activos INTEGER NOT NULL DEFAULT 1,
    escenario_elegido VARCHAR(30) NOT NULL DEFAULT 'balanceado',

    -- Estimaciones iniciales (snapshot del simulador)
    dias_estimados NUMERIC(8,2),
    hh_estimadas NUMERIC(10,2),
    costo_estimado NUMERIC(14,2),

    -- Resultados reales al cierre del proyecto
    dias_reales NUMERIC(8,2) NOT NULL,
    hh_reales NUMERIC(10,2) NOT NULL,
    costo_real NUMERIC(14,2),
    personal_real INTEGER,

    -- Desviaciones calculadas (útil para auditoría y ML)
    desviacion_dias_pct NUMERIC(8,2) GENERATED ALWAYS AS (
        CASE WHEN dias_estimados IS NOT NULL AND dias_estimados > 0
             THEN ROUND(((dias_reales - dias_estimados) / dias_estimados) * 100, 2)
             ELSE NULL END
    ) STORED,
    desviacion_hh_pct NUMERIC(8,2) GENERATED ALWAYS AS (
        CASE WHEN hh_estimadas IS NOT NULL AND hh_estimadas > 0
             THEN ROUND(((hh_reales - hh_estimadas) / hh_estimadas) * 100, 2)
             ELSE NULL END
    ) STORED,

    exito_score SMALLINT CHECK (exito_score BETWEEN 1 AND 5) DEFAULT 4,
    incidencias TEXT,
    lecciones_aprendidas TEXT,
    creado_por VARCHAR(120) DEFAULT 'sistema_mantex',
    fecha_cierre DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.experiencia_equipos_detalle (
    id SERIAL PRIMARY KEY,
    experiencia_id INTEGER NOT NULL REFERENCES public.experiencias_proyectos(id) ON DELETE CASCADE,
    equipo_id INTEGER NOT NULL REFERENCES public.equipos(id) ON DELETE CASCADE,
    horas_uso_reales NUMERIC(10,2) DEFAULT 0,
    adecuado BOOLEAN DEFAULT true,
    observaciones TEXT,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_exp_tipo_altura
    ON public.experiencias_proyectos (tipo_trabajo, altura_metros, area_m2);
CREATE INDEX IF NOT EXISTS idx_exp_eq_equipo
    ON public.experiencia_equipos_detalle (equipo_id);
