// Listar todas as rifas
export const listarRifas = async (req, res) => {
    try {
        res.status(200).json({
            mensagem: "Listagem de rifas"
        });
    }
    catch (error) {
        res.status(500).json({
            mensagem: "Erro ao listar rifas"
        });
    }
};
// Buscar rifa por ID
export const buscarRifaPorId = async (req, res) => {
    try {
        const { id } = req.params;
        res.status(200).json({
            mensagem: "Buscar rifa",
            id
        });
    }
    catch (error) {
        res.status(500).json({
            mensagem: "Erro ao buscar rifa"
        });
    }
};
// Listar números da rifa
export const listarNumeros = async (req, res) => {
    try {
        res.status(200).json({
            mensagem: "Listagem de números"
        });
    }
    catch (error) {
        res.status(500).json({
            mensagem: "Erro ao listar números"
        });
    }
};
//# sourceMappingURL=rifasController.js.map