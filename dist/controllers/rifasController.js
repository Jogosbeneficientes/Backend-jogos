"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listarNumeros = exports.buscarRifaPorId = exports.listarRifas = void 0;
// Listar todas as rifas
const listarRifas = async (req, res) => {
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
exports.listarRifas = listarRifas;
// Buscar rifa por ID
const buscarRifaPorId = async (req, res) => {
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
exports.buscarRifaPorId = buscarRifaPorId;
// Listar números da rifa
const listarNumeros = async (req, res) => {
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
exports.listarNumeros = listarNumeros;
