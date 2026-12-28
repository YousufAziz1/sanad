# Future AGI tracing + eval wiring (optional, env key only — never commit secrets)
# pip install fi-instrumentation-otel traceai-openai ai-evaluation
# Key: app.futureagi.com console se lo, .env me FI_API_KEY rakho (dekho .env.example).
# Bina key ke SANAD deterministic demo mode me chalta hai — tracing kabhi blocker nahi.
import os

def init_tracing():
    key = os.getenv("FI_API_KEY")
    if not key:
        print("FI_API_KEY not set — running without tracing (deterministic demo mode)")
        return None
    from fi_instrumentation import register
    from fi_instrumentation.fi_types import ProjectType
    return register(project_type=ProjectType.OBSERVE, project_name="sanad")

def faithfulness_eval(output, context):
    """Verdict summary source ke prati faithful hai ya nahi — Future AGI eval."""
    from fi.evals import evaluate
    return evaluate("faithfulness", output=output, context=context)

if __name__ == "__main__":
    init_tracing()
    print("SANAD tracing ready")
