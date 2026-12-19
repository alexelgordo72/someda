import json
import os
from datetime import datetime
import pandas as pd
import psycopg2
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import train_test_split

DB_CONFIG = {
    "host": os.environ.get("PGHOST", "127.0.0.1"),
    "port": int(os.environ.get("PGPORT", "5432")),
    "dbname": os.environ.get("PGDATABASE", "mantex"),
    "user": os.environ.get("PGUSER", "postgres"),
    "password": os.environ.get("PGPASSWORD", ""),
}

def cargar_datos():
    if DB_CONFIG["password"]:
        conn = psycopg2.connect(**DB_CONFIG)
    else:
        conn = psycopg2.connect(host="127.0.0.1", port=5432, dbname="mantex", user="postgres")
    query = """
        SELECT id, altura_metros, area_m2, frentes_activos,
               COALESCE(dias_estimados, 1) AS dias_estimados,
               COALESCE(hh_estimadas, 8) AS hh_estimadas,
               dias_reales, hh_reales, exito_score
        FROM experiencias_proyectos
        WHERE dias_reales IS NOT NULL AND hh_reales IS NOT NULL
    """
    df = pd.read_sql(query, conn)
    conn.close()
    return df

def main():
    df = cargar_datos()
    print(f"Registros de experiencia disponibles: {len(df)}")
    if len(df) < 10:
        print("Aún hay menos de 10 proyectos cerrados con métricas reales. El simulador usará ajuste histórico incremental/reglas hasta acumular más datos.")
        return

    features = ["altura_metros", "area_m2", "frentes_activos", "dias_estimados", "hh_estimadas", "exito_score"]
    X = df[features].astype(float)
    y_dias = df["dias_reales"].astype(float)
    y_hh = df["hh_reales"].astype(float)

    X_train, X_test, y_dias_train, y_dias_test, y_hh_train, y_hh_test = train_test_split(
        X, y_dias, y_hh, test_size=0.25, random_state=42
    )

    rf_dias = RandomForestRegressor(n_estimators=100, random_state=42)
    rf_hh = RandomForestRegressor(n_estimators=100, random_state=42)

    rf_dias.fit(X_train, y_dias_train)
    rf_hh.fit(X_train, y_hh_train)

    mae_dias = mean_absolute_error(y_dias_test, rf_dias.predict(X_test))
    mae_hh = mean_absolute_error(y_hh_test, rf_hh.predict(X_test))

    reporte = {
        "entrenado_en": datetime.utcnow().isoformat() + "Z",
        "muestras": len(df),
        "mae_dias": round(float(mae_dias), 3),
        "mae_hh": round(float(mae_hh), 3),
        "features": features,
    }
    out_path = "/home/almofa/mantex-system/ml/artifacts/metricas_rf.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(reporte, f, indent=2)

    print("Modelo Random Forest entrenado. Métricas:", json.dumps(reporte))

if __name__ == "__main__":
    main()
