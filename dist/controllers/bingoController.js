"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listarCartelas = exports.buscarBingoPorId = exports.listarBingos = void 0;
// Listar todas os bingos
const listarBingos = async (req, res) => {
    try {
        res.status(200).json({
            mensagem: "Listagem dos Bingos"
        });
    }
    catch (error) {
        res.status(500).json({
            mensagem: "Erro ao listar os Bingos"
        });
    }
};
exports.listarBingos = listarBingos;
// Buscar rifa por ID
const buscarBingoPorId = async (req, res) => {
    try {
        const { id } = req.params;
        res.status(200).json({
            mensagem: "Buscar bingo",
            id
        });
    }
    catch (error) {
        res.status(500).json({
            mensagem: "Erro ao buscar bingo"
        });
    }
};
exports.buscarBingoPorId = buscarBingoPorId;
// Listar números da rifa
const listarCartelas = async (req, res) => {
    try {
        res.status(200).json({
            mensagem: "Listagem das cartelas"
        });
    }
    catch (error) {
        res.status(500).json({
            mensagem: "Erro ao listar as cartelas"
        });
    }
};
exports.listarCartelas = listarCartelas;
