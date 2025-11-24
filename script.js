// =========================
// Variables globales
// =========================
let chart = null;
let currentFunction = "x^2";
let view = {
    xMin: -1,
    xMax: 3,
    baseXMin: -1,
    baseXMax: 3
};

// =========================
// Inicialización
// =========================
document.addEventListener('DOMContentLoaded', () => {
    initChart();
    setupEventListeners();
    updateFunctionPreview();
    document.getElementById('function-input').focus();
    
    // Verificar si Algebrite está cargado
    setTimeout(() => {
        if (typeof Algebrite !== 'undefined') {
            console.log('✅ Algebrite cargado correctamente');
            showSuccess('✅ Calculadora analítica lista para usar');
        } else {
            console.log('❌ Algebrite no está disponible');
            showSuccess('🔄 Usando método analítico básico');
        }
    }, 1000);
});

// =========================
// Utilidades matemáticas avanzadas
// =========================
function safeEvaluate(func, x) {
    try {
        return func.evaluate({ x: x });
    } catch (error) {
        return NaN;
    }
}

function validateAndCleanFunction(funcStr) {
    if (!funcStr || funcStr.trim() === '') return 'x^2';

    // Remover "dx" si está presente
    let cleaned = funcStr.trim().replace(/\s*dx$/g, '');
    
    cleaned = cleaned
        .replace(/[{}]/g, '')
        .replace(/²/g, '^2')
        .replace(/³/g, '^3')
        .replace(/√/g, 'sqrt')
        .replace(/π/g, 'pi')
        .replace(/ℯ/g, 'e')
        .replace(/ln/g, 'log');

    return cleaned;
}

function formatMathExpression(expr) {
    if (!expr) return 'x^2';
    
    let formatted = expr
        .replace(/\*/g, '\\cdot ')
        .replace(/sin/g, '\\sin')
        .replace(/cos/g, '\\cos')
        .replace(/tan/g, '\\tan')
        .replace(/log/g, '\\ln')
        .replace(/pi/g, '\\pi')
        .replace(/exp/g, 'e^')
        .replace(/sqrt/g, '\\sqrt');

    // Formatear potencias
    formatted = formatted.replace(/([a-zA-Z0-9)\]])\^(\d+)/g, '$1^{$2}');

    return formatted;
}

// =========================
// MÉTODO ANALÍTICO MEJORADO - PARA FUNCIONES COMPLEJAS
// =========================
function calculateAnalyticIntegral(funcStr, a, b) {
    try {
        console.log('🔍 Calculando integral para:', funcStr, 'de', a, 'a', b);
        
        let primitive = '';
        let numericResult = 0;
        
        // PRIMERO: Intentar con funciones conocidas (más confiable)
        const knownResult = calculateWithKnownPrimitives(funcStr, a, b);
        if (!isNaN(knownResult.numericResult)) {
            console.log('✅ Usando función conocida');
            return {
                value: Math.abs(knownResult.numericResult),
                originalValue: knownResult.numericResult,
                primitive: knownResult.primitive,
                method: 'Analítico',
                symbolic: knownResult.numericResult.toString(),
                wasNegative: knownResult.numericResult < 0,
                success: true
            };
        }
        
        // SEGUNDO: Intentar con Algebrite si está disponible
        if (typeof Algebrite !== 'undefined') {
            try {
                console.log('🔄 Intentando con Algebrite...');
                
                // Preparar la función para Algebrite
                const preparedFunc = prepareFunctionForAlgebrite(funcStr);
                console.log('Función preparada para Algebrite:', preparedFunc);
                
                // Calcular integral definida directamente
                const defIntegralCmd = `defint(${preparedFunc}, x, ${a}, ${b})`;
                console.log('Comando Algebrite:', defIntegralCmd);
                
                const defIntegralResult = Algebrite.run(defIntegralCmd);
                const resultStr = defIntegralResult.toString();
                console.log('Resultado Algebrite:', resultStr);
                
                // Convertir resultado a número
                numericResult = parseSymbolicResult(resultStr);
                
                if (!isNaN(numericResult)) {
                    // Obtener la primitiva
                    const integralCmd = `integrate(${preparedFunc}, x)`;
                    const integralResult = Algebrite.run(integralCmd);
                    primitive = integralResult.toString();
                    
                    console.log('✅ Éxito con Algebrite');
                    
                    return {
                        value: Math.abs(numericResult),
                        originalValue: numericResult,
                        primitive: primitive,
                        method: 'Analítico',
                        symbolic: resultStr,
                        wasNegative: numericResult < 0,
                        success: true
                    };
                }
            } catch (algebriteError) {
                console.log('❌ Algebrite falló:', algebriteError);
            }
        }
        
        // TERCERO: Si todo falla, usar método numérico básico como último recurso
        console.log('🔄 Usando método numérico básico...');
        const func = math.compile(funcStr);
        numericResult = basicNumericIntegration(func, a, b);
        
        if (isNaN(numericResult)) {
            throw new Error('No se pudo calcular la integral');
        }
        
        return {
            value: Math.abs(numericResult),
            originalValue: numericResult,
            primitive: 'Cálculo numérico',
            method: 'Numérico (respaldo)',
            symbolic: numericResult.toString(),
            wasNegative: numericResult < 0,
            success: true
        };
        
    } catch (error) {
        console.error('Error en cálculo:', error);
        throw new Error('No se pudo calcular: ' + error.message);
    }
}

// =========================
// FUNCIONES AUXILIARES MEJORADAS
// =========================
function prepareFunctionForAlgebrite(funcStr) {
    // Preparar la función para la sintaxis de Algebrite
    return funcStr
        .replace(/\^/g, '**')  // Convertir ^ a **
        .replace(/sin/g, 'Sin')
        .replace(/cos/g, 'Cos')
        .replace(/tan/g, 'Tan')
        .replace(/log/g, 'Log')
        .replace(/exp/g, 'Exp')
        .replace(/sqrt/g, 'Sqrt');
}

function parseSymbolicResult(resultStr) {
    // Convertir resultado simbólico a número
    try {
        // Si es un número directo
        if (!isNaN(parseFloat(resultStr))) {
            return parseFloat(resultStr);
        }
        
        // Si es una fracción (ej: "8/3")
        if (resultStr.includes('/')) {
            const parts = resultStr.split('/');
            if (parts.length === 2) {
                const numerator = parseFloat(parts[0]);
                const denominator = parseFloat(parts[1]);
                if (!isNaN(numerator) && !isNaN(denominator) && denominator !== 0) {
                    return numerator / denominator;
                }
            }
        }
        
        // Si contiene pi
        if (resultStr.includes('pi')) {
            const piValue = Math.PI;
            const withoutPi = resultStr.replace(/pi/g, '*' + piValue);
            return math.evaluate(withoutPi);
        }
        
        return NaN;
    } catch (error) {
        return NaN;
    }
}

function calculateWithKnownPrimitives(funcStr, a, b) {
    const cleanedFunc = funcStr.toLowerCase().replace(/\s/g, '');
    
    console.log('Buscando función conocida:', cleanedFunc);
    
    // EXPANDIR LISTA DE FUNCIONES CONOCIDAS
    const knownPrimitives = {
        // Polinomios básicos
        'x^2': { 
            primitive: 'x³/3', 
            calc: (a, b) => (Math.pow(b, 3) - Math.pow(a, 3)) / 3 
        },
        'x^3': { 
            primitive: 'x⁴/4', 
            calc: (a, b) => (Math.pow(b, 4) - Math.pow(a, 4)) / 4 
        },
        'x': { 
            primitive: 'x²/2', 
            calc: (a, b) => (Math.pow(b, 2) - Math.pow(a, 2)) / 2 
        },
        
        // Polinomios lineales
        '2x+3': {
            primitive: 'x² + 3x',
            calc: (a, b) => {
                const F_b = Math.pow(b, 2) + 3*b;
                const F_a = Math.pow(a, 2) + 3*a;
                return F_b - F_a;
            }
        },
        '3x+1': {
            primitive: '(3/2)x² + x',
            calc: (a, b) => (3/2)*(b**2 - a**2) + (b - a)
        },
        '5x-2': {
            primitive: '(5/2)x² - 2x',
            calc: (a, b) => (5/2)*(b**2 - a**2) - 2*(b - a)
        },
        '4x+5': {
            primitive: '2x² + 5x',
            calc: (a, b) => 2*(b**2 - a**2) + 5*(b - a)
        },
        'x+1': {
            primitive: '(1/2)x² + x',
            calc: (a, b) => (1/2)*(b**2 - a**2) + (b - a)
        },
        '2x-1': {
            primitive: 'x² - x',
            calc: (a, b) => (b**2 - a**2) - (b - a)
        },
        
        // Polinomios cuadráticos
        'x^2+2x+1': {
            primitive: 'x³/3 + x² + x',
            calc: (a, b) => (b**3 - a**3)/3 + (b**2 - a**2) + (b - a)
        },
        '2x^2+3x-1': {
            primitive: '(2/3)x³ + (3/2)x² - x',
            calc: (a, b) => (2/3)*(b**3 - a**3) + (3/2)*(b**2 - a**2) - (b - a)
        },
        'x^2-4x+3': {
            primitive: 'x³/3 - 2x² + 3x',
            calc: (a, b) => (b**3 - a**3)/3 - 2*(b**2 - a**2) + 3*(b - a)
        },
        
        // Funciones trigonométricas
        'sin(x)': { 
            primitive: '-cos(x)', 
            calc: (a, b) => -Math.cos(b) + Math.cos(a) 
        },
        'cos(x)': { 
            primitive: 'sin(x)', 
            calc: (a, b) => Math.sin(b) - Math.sin(a) 
        },
        'tan(x)': {
            primitive: '-ln|cos(x)|',
            calc: (a, b) => -Math.log(Math.abs(Math.cos(b))) + Math.log(Math.abs(Math.cos(a)))
        },
        
        // Exponenciales
        'exp(x)': { 
            primitive: 'exp(x)', 
            calc: (a, b) => Math.exp(b) - Math.exp(a) 
        },
        'e^x': { 
            primitive: 'e^x', 
            calc: (a, b) => Math.exp(b) - Math.exp(a) 
        },
        '2^x': {
            primitive: '2^x/ln(2)',
            calc: (a, b) => (Math.pow(2, b) - Math.pow(2, a)) / Math.log(2)
        },
        
        // Logarítmicas
        '1/x': { 
            primitive: 'ln|x|', 
            calc: (a, b) => Math.log(Math.abs(b)) - Math.log(Math.abs(a)) 
        },
        'log(x)': {
            primitive: 'x·log(x) - x',
            calc: (a, b) => (b*Math.log(b) - b) - (a*Math.log(a) - a)
        },
        
        // Radicales
        'sqrt(x)': { 
            primitive: '(2/3)x^(3/2)', 
            calc: (a, b) => (2/3) * (Math.pow(b, 1.5) - Math.pow(a, 1.5)) 
        },
        '1/sqrt(x)': {
            primitive: '2√x',
            calc: (a, b) => 2 * (Math.sqrt(b) - Math.sqrt(a))
        }
    };
    
    // Buscar coincidencia exacta
    if (knownPrimitives[cleanedFunc]) {
        const result = knownPrimitives[cleanedFunc].calc(a, b);
        return {
            numericResult: result,
            primitive: knownPrimitives[cleanedFunc].primitive
        };
    }
    
    // Buscar patrones (para polinomios ax + b)
    const linearMatch = cleanedFunc.match(/^([\d\.]*)x([\+\-])([\d\.]+)$/);
    if (linearMatch) {
        const a_val = parseFloat(linearMatch[1]) || 1;
        const sign = linearMatch[2];
        const b_val = parseFloat(linearMatch[3]);
        const final_b = sign === '+' ? b_val : -b_val;
        
        const primitive = `(${a_val/2})x² + ${final_b}x`;
        const result = (a_val/2)*(b**2 - a**2) + final_b*(b - a);
        
        return { numericResult: result, primitive: primitive };
    }
    
    // Buscar patrones para ax^2 + bx + c
    const quadraticMatch = cleanedFunc.match(/^([\d\.]*)x\^2([\+\-])([\d\.]*)x([\+\-])([\d\.]+)$/);
    if (quadraticMatch) {
        const a_val = parseFloat(quadraticMatch[1]) || 1;
        const sign1 = quadraticMatch[2];
        const b_val = parseFloat(quadraticMatch[3]) || 1;
        const sign2 = quadraticMatch[4];
        const c_val = parseFloat(quadraticMatch[5]);
        
        const final_b = sign1 === '+' ? b_val : -b_val;
        const final_c = sign2 === '+' ? c_val : -c_val;
        
        const primitive = `(${a_val/3})x³ + (${final_b/2})x² + ${final_c}x`;
        const result = (a_val/3)*(b**3 - a**3) + (final_b/2)*(b**2 - a**2) + final_c*(b - a);
        
        return { numericResult: result, primitive: primitive };
    }
    
    // Verificar si es una constante
    if (!isNaN(parseFloat(cleanedFunc))) {
        const constant = parseFloat(cleanedFunc);
        return {
            numericResult: constant * (b - a),
            primitive: `${constant}x`
        };
    }
    
    return { numericResult: NaN, primitive: '' };
}

function basicNumericIntegration(func, a, b, steps = 1000) {
    // Método del trapecio simple como respaldo
    const h = (b - a) / steps;
    let sum = 0;
    
    for (let i = 0; i <= steps; i++) {
        const x = a + i * h;
        const y = safeEvaluate(func, x);
        
        if (!isNaN(y)) {
            if (i === 0 || i === steps) {
                sum += y;
            } else {
                sum += 2 * y;
            }
        }
    }
    
    return (h / 2) * sum;
}

// =========================
// Gráfico y visualización
// =========================
function initChart() {
    const ctx = document.getElementById('graph').getContext('2d');
    
    if (chart) chart.destroy();
    
    chart = new Chart(ctx, {
        type: 'line',
        data: {
            datasets: [
                {
                    label: 'f(x)',
                    data: [],
                    borderWidth: 3,
                    pointRadius: 0,
                    fill: false,
                    borderColor: '#6366f1',
                    tension: 0.1
                },
                {
                    label: 'Área bajo la curva',
                    data: [],
                    borderWidth: 0,
                    pointRadius: 0,
                    fill: true,
                    backgroundColor: 'rgba(99, 102, 241, 0.4)'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    type: 'linear',
                    title: { display: true, text: 'x', color: '#e5e7eb' },
                    grid: { color: 'rgba(148, 163, 184, 0.2)' },
                    ticks: { color: '#e5e7eb' }
                },
                y: {
                    title: { display: true, text: 'f(x)', color: '#e5e7eb' },
                    grid: { color: 'rgba(148, 163, 184, 0.2)' },
                    ticks: { color: '#e5e7eb' }
                }
            },
            plugins: {
                legend: { 
                    display: true,
                    labels: { color: '#e5e7eb' }
                },
                tooltip: { 
                    enabled: true,
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    titleColor: '#e5e7eb',
                    bodyColor: '#e5e7eb'
                }
            }
        }
    });
}

function updateChartData(func, xMin, xMax, a, b) {
    if (!chart) return;
    
    const steps = 300;
    const step = (xMax - xMin) / steps;
    const curveData = [];
    const areaData = [];
    
    // Datos de la curva principal
    for (let i = 0; i <= steps; i++) {
        const x = xMin + i * step;
        const y = safeEvaluate(func, x);
        
        curveData.push({ x: x, y: isNaN(y) ? null : y });
        
        // Para el área, usar valor absoluto si es negativo
        let areaY = (x >= a && x <= b && !isNaN(y)) ? y : null;
        if (areaY !== null && areaY < 0) {
            areaY = Math.abs(areaY);
        }
        areaData.push({ x: x, y: areaY });
    }
    
    chart.data.datasets[0].data = curveData;
    chart.data.datasets[1].data = areaData;
    chart.update();
}

function plotFunction(func, a, b) {
    if (isNaN(a) || isNaN(b) || a === b) return;
    
    const sortedA = Math.min(a, b);
    const sortedB = Math.max(a, b);
    const padding = Math.max((sortedB - sortedA) * 0.2, 1);
    
    view.baseXMin = sortedA - padding;
    view.baseXMax = sortedB + padding;
    view.xMin = view.baseXMin;
    view.xMax = view.baseXMax;
    
    updateChartData(func, view.xMin, view.xMax, sortedA, sortedB);
}

// =========================
// Interfaz de usuario
// =========================
function updateFunctionPreview() {
    const rawFunc = document.getElementById('function-input').value.trim() || 'x^2';
    const funcStr = validateAndCleanFunction(rawFunc);
    currentFunction = funcStr;
    
    const a = document.getElementById('lower-limit').value;
    const b = document.getElementById('upper-limit').value;
    
    const aLabel = a === '' ? 'a' : a;
    const bLabel = b === '' ? 'b' : b;
    
    const preview = document.getElementById('function-preview');
    preview.innerHTML = `\\( f(x) = ${formatMathExpression(funcStr)} \\quad \\text{en } [${aLabel}, ${bLabel}] \\)`;
    
    if (window.MathJax) {
        MathJax.typesetPromise([preview]);
    }
}

function showError(message) {
    const errorElement = document.getElementById('error-message');
    errorElement.innerHTML = message;
    errorElement.style.display = 'block';
    document.getElementById('success-message').style.display = 'none';
}

function showSuccess(message) {
    const successElement = document.getElementById('success-message');
    successElement.textContent = message;
    successElement.style.display = 'block';
    document.getElementById('error-message').style.display = 'none';
}

function clearMessages() {
    document.getElementById('error-message').style.display = 'none';
    document.getElementById('success-message').style.display = 'none';
}

// =========================
// Mostrar resultados
// =========================
function displayResults(analyticInfo, a, b) {
    const areaElement = document.getElementById('area-result');
    const primitiveElement = document.getElementById('primitive-result');
    const evaluationElement = document.getElementById('evaluation-result');
    const integralElement = document.getElementById('integral-expression');
    const methodBadge = document.getElementById('method-badge');
    
    // Actualizar método
    methodBadge.textContent = analyticInfo.method;
    methodBadge.style.background = analyticInfo.method.includes('Analítico') 
        ? 'var(--gradient)' 
        : 'var(--gradient-secondary)';
    
    // Mostrar valor positivo para el área
    if (analyticInfo.wasNegative) {
        areaElement.innerHTML = `${analyticInfo.value.toFixed(8)} <span style="color: #f59e0b; font-size: 0.8em;">(valor absoluto)</span>`;
    } else {
        areaElement.textContent = analyticInfo.value.toFixed(8);
    }
    
    primitiveElement.textContent = analyticInfo.primitive;
    
    // Mostrar evaluación
    if (analyticInfo.wasNegative) {
        evaluationElement.innerHTML = 
            `F(${b}) - F(${a}) = ${analyticInfo.originalValue.toFixed(6)}<br>
            <span style="color: #f59e0b; font-size: 0.9em;">|Área| = ${analyticInfo.value.toFixed(6)}</span>`;
    } else {
        evaluationElement.textContent = `F(${b}) - F(${a}) = ${analyticInfo.value.toFixed(6)}`;
    }
    
    // Expresión integral
    let integralExpression;
    if (analyticInfo.wasNegative) {
        integralExpression = 
            `\\left| \\int_{${a}}^{${b}} ${formatMathExpression(currentFunction)}\\,dx \\right| = ${analyticInfo.value.toFixed(6)}`;
    } else {
        integralExpression = 
            `\\int_{${a}}^{${b}} ${formatMathExpression(currentFunction)}\\,dx = ${analyticInfo.value.toFixed(6)}`;
    }
    
    integralElement.innerHTML = `\\( ${integralExpression} \\)`;
    
    // Animaciones
    areaElement.classList.remove('pulse');
    void areaElement.offsetWidth;
    areaElement.classList.add('pulse');
    
    if (window.MathJax) {
        MathJax.typesetPromise([integralElement]);
    }
}

// =========================
// Funciones principales - SOLO MÉTODO ANALÍTICO
// =========================
function calculateIntegral() {
    clearMessages();
    
    const rawFunc = document.getElementById('function-input').value.trim();
    if (!rawFunc) {
        showError('❌ Por favor ingresa una función f(x).');
        return;
    }
    
    const funcStr = validateAndCleanFunction(rawFunc);
    const a = parseFloat(document.getElementById('lower-limit').value);
    const b = parseFloat(document.getElementById('upper-limit').value);
    
    if (isNaN(a) || isNaN(b)) {
        showError('❌ Por favor ingresa límites numéricos válidos para a y b.');
        return;
    }
    
    if (a >= b) {
        showError('❌ El límite inferior debe ser menor que el límite superior.');
        return;
    }
    
    try {
        const func = math.compile(funcStr);
        
        // SOLO MÉTODO ANALÍTICO
        const analytic = calculateAnalyticIntegral(funcStr, a, b);
        
        displayResults(analytic, a, b);
        plotFunction(func, a, b);
        
        // Mensaje informativo
        let successMessage = `✅ ${analytic.method} encontrado: ${analytic.value.toFixed(6)}`;
        if (analytic.wasNegative) {
            successMessage += ` (se tomó valor absoluto)`;
        }
        
        showSuccess(successMessage);
        
    } catch (error) {
        console.error('Error en cálculo:', error);
        
        if (error.message.includes('No se pudo calcular')) {
            showError(`
                ❌ NO SE PUEDE RESOLVER ANALÍTICAMENTE<br><br>
                <strong>Función ingresada:</strong> ${rawFunc}<br>
                <strong>Problema:</strong> ${error.message}<br><br>
                <strong>Funciones soportadas:</strong><br>
                • Polinomios: x^2, 2x+3, x^2+2x+1<br>
                • Trigonométricas: sin(x), cos(x), tan(x)<br>
                • Exponenciales: exp(x), e^x, 2^x<br>
                • Logarítmicas: 1/x, log(x)<br>
                • Radicales: sqrt(x), 1/sqrt(x)<br>
                • Constantes: 5, 3.14, etc.<br>
            `);
        } else {
            showError('❌ Error al calcular la integral: ' + error.message);
        }
    }
}

// =========================
// Teclado virtual
// =========================
function setupVirtualKeyboard() {
    document.querySelectorAll('.key-btn[data-input]').forEach(btn => {
        btn.addEventListener('click', () => {
            const input = document.getElementById('function-input');
            const start = input.selectionStart;
            const end = input.selectionEnd;
            const value = input.value;
            
            input.value = value.substring(0, start) + btn.getAttribute('data-input') + value.substring(end);
            input.selectionStart = input.selectionEnd = start + btn.getAttribute('data-input').length;
            input.focus();
            updateFunctionPreview();
        });
    });
    
    document.getElementById('backspace-btn').addEventListener('click', () => {
        const input = document.getElementById('function-input');
        const start = input.selectionStart;
        const end = input.selectionEnd;
        
        if (start === end && start > 0) {
            input.value = input.value.substring(0, start - 1) + input.value.substring(end);
            input.selectionStart = input.selectionEnd = start - 1;
        } else {
            input.value = input.value.substring(0, start) + input.value.substring(end);
            input.selectionStart = input.selectionEnd = start;
        }
        input.focus();
        updateFunctionPreview();
    });
    
    document.getElementById('clear-btn').addEventListener('click', () => {
        document.getElementById('function-input').value = '';
        document.getElementById('function-input').focus();
        updateFunctionPreview();
    });
}

// =========================
// Ejemplos y utilidades
// =========================
function setupExampleButtons() {
    document.querySelectorAll('.example-btn').forEach(button => {
        button.addEventListener('click', () => {
            const func = button.getAttribute('data-func');
            document.getElementById('function-input').value = func;
            document.getElementById('function-input').focus();
            updateFunctionPreview();
            showSuccess(`📝 Función "${func}" cargada. Haz clic en "Calcular Integral" para resolver analíticamente.`);
        });
    });
}

function clearAll() {
    document.getElementById('function-input').value = 'x^2';
    document.getElementById('lower-limit').value = '0';
    document.getElementById('upper-limit').value = '2';
    
    document.getElementById('area-result').textContent = '-';
    document.getElementById('primitive-result').textContent = '-';
    document.getElementById('evaluation-result').textContent = '-';
    document.getElementById('integral-expression').innerHTML = '';
    
    clearMessages();
    updateFunctionPreview();
    initChart();
    
    showSuccess('🔄 Calculadora reiniciada. Lista para nuevos cálculos analíticos.');
}

// =========================
// Controles del gráfico
// =========================
function zoom(factor) {
    const center = (view.xMin + view.xMax) / 2;
    const halfRange = (view.xMax - view.xMin) / 2 * factor;
    
    view.xMin = center - halfRange;
    view.xMax = center + halfRange;
    
    updateCurrentView();
}

function zoomIn() { zoom(0.7); }
function zoomOut() { zoom(1.3); }

function resetView() {
    view.xMin = view.baseXMin;
    view.xMax = view.baseXMax;
    updateCurrentView();
}

function updateCurrentView() {
    const funcStr = validateAndCleanFunction(
        document.getElementById('function-input').value.trim() || 'x^2'
    );
    const a = parseFloat(document.getElementById('lower-limit').value);
    const b = parseFloat(document.getElementById('upper-limit').value);
    
    try {
        const func = math.compile(funcStr);
        if (!isNaN(a) && !isNaN(b)) {
            updateChartData(func, view.xMin, view.xMax, Math.min(a, b), Math.max(a, b));
        }
    } catch (e) {}
}

// =========================
// Configuración de eventos
// =========================
function setupEventListeners() {
    // Entradas
    document.getElementById('function-input').addEventListener('input', updateFunctionPreview);
    document.getElementById('lower-limit').addEventListener('input', updateFunctionPreview);
    document.getElementById('upper-limit').addEventListener('input', updateFunctionPreview);
    
    // Botones principales
    document.getElementById('calculate-btn').addEventListener('click', calculateIntegral);
    document.getElementById('clear-all-btn').addEventListener('click', clearAll);
    
    // Teclado virtual
    setupVirtualKeyboard();
    
    // Controles del gráfico
    document.getElementById('zoom-in').addEventListener('click', zoomIn);
    document.getElementById('zoom-out').addEventListener('click', zoomOut);
    document.getElementById('reset-view').addEventListener('click', resetView);
    
    // Ejemplos
    setupExampleButtons();
    
    // Enter para calcular
    document.getElementById('function-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            calculateIntegral();
        }
    });
}