import './style.css'

let displayEl = document.getElementById("display");

let expression = "";
let justCalculated = false;

const OPS = { "÷": "/", "⋅": "*", "+": "+", "-": "-" };
const PRECEDENCE = { "/": 2, "*": 2, "+": 1, "-": 1 };

function isOperator(ch) {
    return ch in OPS;
}

function lastChar() {
    return expression.trimEnd().slice(-1);
}

function input(value) {
    const strVal = value.toString();

    if (isOperator(strVal)) {
        if (expression === "") return;
        const last = lastChar();
        if (isOperator(last)) {
            expression = expression.trimEnd().slice(0, -1).trimEnd() + " " + strVal + " ";
        } else {
            expression = expression + " " + strVal + " ";
        }
        justCalculated = false;
        displayEl.textContent = expression;
        return;
    }

    if (strVal === ".") {
        const tokens = expression.trim().split(/\s+/);
        const lastToken = tokens[tokens.length - 1];
        if (!lastToken || isOperator(lastToken)) {
            expression += "0.";
        } else if (lastToken.includes(".")) {
            return;
        } else {
            expression += ".";
        }
        justCalculated = false;
        displayEl.textContent = expression.replaceAll("__PI__", "π") || "0";
        return;
    }

    if (justCalculated) {
        expression = strVal;
        justCalculated = false;
        displayEl.textContent = expression;
        return;
    }

    expression += strVal;
    displayEl.textContent = expression.replaceAll("__PI__", "π") || "0";
}

function calculate() {
    if (expression === "") return;

    try {
        const result = evaluateExpression(expression.replaceAll("__PI__", Math.PI.toString()));
        if (!isFinite(result)) {
            displayEl.textContent = "Error";
            expression = "";
            return;
        }
        const rounded = parseFloat(result.toPrecision(12));
        displayEl.textContent = rounded.toString();
        expression = rounded.toString();
        justCalculated = true;
    } catch (e) {
        displayEl.textContent = "Error";
        expression = "";
    }
}

function resetCalc() {
    expression = "";
    justCalculated = false;
    displayEl.textContent = "0";
}

function inputPi() {
    if (justCalculated) {
        expression = "__PI__";
        justCalculated = false;
    } else if (expression === "") {
        expression = "__PI__";
    } else {
        const last = lastChar();
        if (!isOperator(last) && last !== "(") {
            expression += " ⋅ __PI__";
        } else {
            expression += "__PI__";
        }
    }
    displayEl.textContent = expression.replaceAll("__PI__", "π");
}

function backspace() {
    if (justCalculated) {
        resetCalc();
        return;
    }
    expression = expression.trimEnd();
    if (expression.length === 0) {
        displayEl.textContent = "0";
        return;
    }
    if (expression.endsWith("__PI__")) {
        expression = expression.slice(0, -6).trimEnd();
        if (expression.endsWith("⋅")) expression = expression.slice(0, -1).trimEnd();
        displayEl.textContent = expression.replaceAll("__PI__", "π") || "0";
        return;
    }
    const lastCh = lastChar();
    if (isOperator(lastCh)) {
        expression = expression.slice(0, -1).trimEnd();
    } else {
        expression = expression.slice(0, -1);
    }
    displayEl.textContent = expression || "0";
}

function percent() {
    if (expression === "" || justCalculated) {
        const current = parseFloat(displayEl.textContent);
        if (!isNaN(current)) {
            const result = parseFloat((current / 100).toPrecision(12));
            expression = result.toString();
            displayEl.textContent = expression;
            justCalculated = false;
        }
        return;
    }
    const match = expression.match(/^(.*?)(\-?[\d.]+)(\s*)$/);
    if (match) {
        const before = match[1];
        const num = parseFloat(match[2]) / 100;
        const rounded = parseFloat(num.toPrecision(12));
        expression = before + rounded.toString();
        displayEl.textContent = expression;
    }
}

function parenthesis() {
    const openCount = (expression.match(/\(/g) || []).length;
    const closeCount = (expression.match(/\)/g) || []).length;
    const last = lastChar();

    if (openCount === closeCount || isOperator(last) || last === "(" || expression === "") {
        if (expression !== "" && !isOperator(last) && last !== "(") {
            expression += " ⋅ (";
        } else {
            expression += "(";
        }
    } else {
        expression += ")";
    }
    justCalculated = false;
    displayEl.textContent = expression || "0";
}

function evaluateExpression(exprStr) {
    const tokens = tokenize(exprStr);
    const outputQueue = [];
    const operatorStack = [];

    for (const token of tokens) {
        if (typeof token === "number") {
            outputQueue.push(token);
        } else if (isOperator(token)) {
            const realOp = OPS[token];
            while (
                operatorStack.length > 0 &&
                isOperator(operatorStack[operatorStack.length - 1]) &&
                PRECEDENCE[OPS[operatorStack[operatorStack.length - 1]]] >= PRECEDENCE[realOp]
            ) {
                outputQueue.push(operatorStack.pop());
            }
            operatorStack.push(token);
        } else if (token === "(") {
            operatorStack.push(token);
        } else if (token === ")") {
            while (operatorStack.length > 0 && operatorStack[operatorStack.length - 1] !== "(") {
                outputQueue.push(operatorStack.pop());
            }
            operatorStack.pop();
        }
    }

    while (operatorStack.length > 0) {
        outputQueue.push(operatorStack.pop());
    }

    const stack = [];
    for (const token of outputQueue) {
        if (typeof token === "number") {
            stack.push(token);
        } else {
            const b = stack.pop();
            const a = stack.pop();
            const op = OPS[token];
            switch (op) {
                case "+": stack.push(a + b); break;
                case "-": stack.push(a - b); break;
                case "*": stack.push(a * b); break;
                case "/":
                    if (b === 0) throw new Error("Division by zero");
                    stack.push(a / b);
                    break;
            }
        }
    }

    return stack[0];
}

function tokenize(exprStr) {
    const tokens = [];
    let i = 0;
    const str = exprStr.trim();

    while (i < str.length) {
        if (str[i] === " ") { i++; continue; }

        if (str[i] === "-" && (tokens.length === 0 || isOperator(tokens[tokens.length - 1]))) {
            let numStr = "-";
            i++;
            while (i < str.length && str[i].match(/[0-9]/)) { numStr += str[i++]; }
            if (str[i] === ".") { numStr += str[i++]; }
            while (i < str.length && str[i].match(/[0-9]/)) { numStr += str[i++]; }
            tokens.push(parseFloat(numStr));
            continue;
        }

        if (str[i].match(/[0-9]/)) {
            let numStr = "";
            while (i < str.length && (str[i].match(/[0-9]/) || str[i] === ".")) {
                numStr += str[i++];
            }
            tokens.push(parseFloat(numStr));
            continue;
        }

        if (isOperator(str[i])) { tokens.push(str[i]); i++; continue; }
        if (str[i] === "(" || str[i] === ")") { tokens.push(str[i]); i++; continue; }

        i++;
    }

    return tokens;
}

// Wire up all buttons via addEventListener
document.getElementById("clear-btn").addEventListener("click", resetCalc);
document.getElementById("paren-btn").addEventListener("click", parenthesis);
document.getElementById("percent-btn").addEventListener("click", percent);
document.getElementById("divi-btn").addEventListener("click", () => input("÷"));

document.getElementById("7-btn").addEventListener("click", () => input(7));
document.getElementById("8-btn").addEventListener("click", () => input(8));
document.getElementById("9-btn").addEventListener("click", () => input(9));
document.getElementById("mult-btn").addEventListener("click", () => input("⋅"));

document.getElementById("4-btn").addEventListener("click", () => input(4));
document.getElementById("5-btn").addEventListener("click", () => input(5));
document.getElementById("6-btn").addEventListener("click", () => input(6));
document.getElementById("add-btn").addEventListener("click", () => input("+"));

document.getElementById("1-btn").addEventListener("click", () => input(1));
document.getElementById("2-btn").addEventListener("click", () => input(2));
document.getElementById("3-btn").addEventListener("click", () => input(3));
document.getElementById("subtract-btn").addEventListener("click", () => input("-"));

document.getElementById("0-btn").addEventListener("click", () => input(0));
document.getElementById("decimal-btn").addEventListener("click", () => input("."));
document.getElementById("pi-btn").addEventListener("click", inputPi);
document.getElementById("equals-btn").addEventListener("click", calculate);