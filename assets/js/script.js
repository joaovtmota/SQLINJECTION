// --- DATABASE GLOBAL ---
// Se o aluno deletar isso aqui, o login para de funcionar.
let usersTable = [
    {id: 101, name: "Alice", pass: "wonder123", role: "User"},
    {id: 105, name: "Bob", pass: "builder99", role: "User"},
    {id: 999, name: "ADMIN", pass: "root_master_2025", role: "Admin"}
];
let dbDeleted = false;

// --- NAVEGAÇÃO ---
function alternarTela(tela) {
    if(tela === 'lab') {
        document.getElementById('telaLab').classList.remove('hidden');
        document.getElementById('telaLogin').classList.add('hidden');
        document.getElementById('btnLab').classList.add('active');
        document.getElementById('btnLogin').classList.remove('active');
    } else {
        document.getElementById('telaLab').classList.add('hidden');
        document.getElementById('telaLogin').classList.remove('hidden');
        document.getElementById('btnLab').classList.remove('active');
        document.getElementById('btnLogin').classList.add('active');
        document.getElementById('loginFeedback').innerHTML = ""; // Limpa msg anterior
    }
}

// --- LÓGICA VULNERÁVEL (O CORAÇÃO DA AULA) ---
function executarVulneravel(e) {
    e.preventDefault();
    const input = document.getElementById('inputUnsafe').value;
    const consoleBox = document.getElementById('consoleUnsafe');
    const resultBox = document.getElementById('resultUnsafe');
    
    // 1. Checa se o banco existe
    if (dbDeleted) {
        consoleBox.innerHTML = `<span class="console-error">> CRITICAL ERROR: Connection Refused. Table 'Users' does not exist.</span>`;
        resultBox.innerHTML = "Erro de conexão.";
        return;
    }

    // 2. Simula a Query Visual
    // Se usar UNION, a query visual muda para mostrar que ele injetou colunas
    const queryVisual = `SELECT id, nome FROM users WHERE id = <span class="highlight">${input}</span>`;
    consoleBox.innerHTML = `> Query Executada:<br>${queryVisual}<br>--------------------------`;

    let outputData = [];
    let showPassword = false; // Controle de visualização da senha
    let msgLog = "";

    // --- TIPOS DE ATAQUE ---

    // A. ATAQUE DESTRUTIVO (DELETE/DROP)
    if (input.toUpperCase().includes("DELETE") || input.toUpperCase().includes("DROP")) {
        usersTable = []; // Apaga os dados reais
        dbDeleted = true;
        document.getElementById('dbStatusBadge').className = "badge bg-danger";
        document.getElementById('dbStatusBadge').innerText = "OFFLINE / CORRUPTED";
        
        consoleBox.innerHTML += `<br><span class="console-error">> COMMAND EXECUTED: Table 'Users' deleted.</span>`;
        resultBox.innerHTML = `<span class="text-danger fw-bold">A tabela foi apagada com sucesso.</span>`;
        return;
    }

    // B. ATAQUE ROBUSTO (UNION) - AQUI O ALUNO GANHA A SENHA
    // Simula: 105 UNION SELECT nome, senha FROM users
    else if (input.toUpperCase().includes("UNION")) {
        // Verifica se a sintaxe básica do union "faz sentido" (didático)
        msgLog = `<br><span class="text-warning">> INJEÇÃO COMPLEXA DETECTADA (UNION).</span><br>> O atacante forçou a exibição de colunas extras ocultas.`;
        outputData = usersTable;
        showPassword = true; // O segredo é revelado aqui
    }

    // C. ATAQUE SIMPLES (OR 1=1) - MOSTRA USUÁRIOS, MAS SEM SENHA
    else if (/OR\s+['"]?1['"]?=['"]?1/i.test(input) || /OR\s+1=1/i.test(input)) {
        msgLog = `<br><span class="text-warning">> INJEÇÃO SIMPLES DETECTADA (OR 1=1).</span><br>> Listando todos os registros (Campos Padrão: ID, Nome).`;
        outputData = usersTable;
        showPassword = false; // Mantém senha oculta
    }

    // D. BUSCA NORMAL
    else {
        const idBusca = parseInt(input.replace(/[^0-9]/g, ''));
        const user = usersTable.find(u => u.id === idBusca);
        if(user) outputData.push(user);
    }

    // Renderiza Console e Resultado
    consoleBox.innerHTML += msgLog || "<br>> Query executada com sucesso.";
    renderizarTabela(outputData, resultBox, showPassword);
}

// --- LÓGICA SEGURA ---
function executarSeguro(e) {
    e.preventDefault();
    const input = document.getElementById('inputSafe').value;
    const consoleBox = document.getElementById('consoleSafe');
    const resultBox = document.getElementById('resultSafe');

    // Mostra visualmente o Prepared Statement
    consoleBox.innerHTML = `> PREPARE stmt FROM '... WHERE id = ?'<br>> EXECUTE stmt USING '<span class="text-success">${input}</span>'`;

    if (dbDeleted) {
        resultBox.innerHTML = "Erro: Banco de Dados Inacessível.";
        return;
    }

    let outputData = [];
    // Lógica: Tenta achar um ID que seja EXATAMENTE a string digitada.
    // Se digitar "105 OR 1=1", procura um ID com esse texto (não acha nada).
    if (!isNaN(input) && input.trim() !== "") {
        const user = usersTable.find(u => u.id == input);
        if(user) outputData.push(user);
    } else {
        consoleBox.innerHTML += `<br><span class="text-success">> BLOQUEIO: O input foi tratado como texto, injeção neutralizada.</span>`;
    }

    renderizarTabela(outputData, resultBox, false);
}

// --- RENDERIZAÇÃO DA TABELA ---
function renderizarTabela(dados, elemento, mostrarSenha) {
    if (!dados || dados.length === 0) {
        elemento.innerHTML = "Nenhum resultado encontrado.";
        return;
    }

    // Monta cabeçalho
    let html = `<table class="table table-dark table-sm table-striped mt-2 mb-0"><thead><tr><th>ID</th><th>Nome</th>`;
    if (mostrarSenha) html += `<th class="text-danger">SENHA (Vazada)</th>`; // Coluna extra
    html += `</tr></thead><tbody>`;

    // Monta linhas
    dados.forEach(u => {
        html += `<tr><td>${u.id}</td><td>${u.name}</td>`;
        if (mostrarSenha) html += `<td class="password-reveal">${u.pass}</td>`;
        html += `</tr>`;
    });
    html += `</tbody></table>`;
    
    elemento.innerHTML = html;
}

// --- LÓGICA DE LOGIN REAL ---
function tentarLoginReal(e) {
    e.preventDefault();
    const userVal = document.getElementById('loginUser').value;
    const passVal = document.getElementById('loginPass').value;
    const feedback = document.getElementById('loginFeedback');

    if (dbDeleted) {
        feedback.className = "mt-3 text-center fw-bold text-danger";
        feedback.innerHTML = "ERRO 500: Database connection failed. (Você deletou o banco?)";
        return;
    }

    const usuarioEncontrado = usersTable.find(u => 
        u.name.toUpperCase() === userVal.toUpperCase() && u.pass === passVal
    );

    if (usuarioEncontrado) {
        feedback.className = "mt-3 text-center fw-bold text-success";
        feedback.innerHTML = `🔓 ACESSO CONCEDIDO! Bem-vindo, ${usuarioEncontrado.name}. <br>Parabéns, hack bem sucedido.`;
    } else {
        feedback.className = "mt-3 text-center fw-bold text-danger";
        feedback.innerHTML = "⛔ ACESSO NEGADO: Usuário ou senha incorretos.";
    }
}