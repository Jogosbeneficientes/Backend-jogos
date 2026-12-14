// Listar todas as rifas
export const listarVaquinhas = async (req, res) => {
    try {
        res.status(200).json({
            mensagem: "Listagem das vaquinhas"
        });
    }
    catch (error) {
        res.status(500).json({
            mensagem: "Erro ao listar as vaquinhas"
        });
    }
};
// Buscar rifa por ID
export const buscarVaquinhaPorId = async (req, res) => {
    try {
        const { id } = req.params;
        res.status(200).json({
            mensagem: "Buscar vaquinha",
            id
        });
    }
    catch (error) {
        res.status(500).json({
            mensagem: "Erro ao buscar as vaquinhas"
        });
    }
};
// Listar números da rifa
export const listarApoiadores = async (req, res) => {
    try {
        res.status(200).json({
            mensagem: "Listagem dos apoiadores"
        });
    }
    catch (error) {
        res.status(500).json({
            mensagem: "Erro ao listar os apoiadores"
        });
    }
};
export const listarSorteios = async (req, res) => {
    try {
        res.status(200).json({
            mensagem: "Listagem dos sorteios"
        });
    }
    catch (error) {
        res.status(500).json({
            mensagem: "Erro ao listar os sorteios"
        });
    }
};
//# sourceMappingURL=vaquinhaController.js.map