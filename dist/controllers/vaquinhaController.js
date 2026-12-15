"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listarSorteios = exports.listarApoiadores = exports.buscarVaquinhaPorId = exports.listarVaquinhas = void 0;
// Listar todas as rifas
const listarVaquinhas = async (req, res) => {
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
exports.listarVaquinhas = listarVaquinhas;
// Buscar rifa por ID
const buscarVaquinhaPorId = async (req, res) => {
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
exports.buscarVaquinhaPorId = buscarVaquinhaPorId;
// Listar números da rifa
const listarApoiadores = async (req, res) => {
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
exports.listarApoiadores = listarApoiadores;
const listarSorteios = async (req, res) => {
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
exports.listarSorteios = listarSorteios;
