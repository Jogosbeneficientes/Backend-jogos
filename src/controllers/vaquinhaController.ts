import { Request, Response } from "express";

// Listar todas as rifas
export const listarVaquinhas = async (req: Request, res: Response) => {
  try {
    res.status(200).json({
      mensagem: "Listagem das vaquinhas"
    });
  } catch (error) {
    res.status(500).json({
      mensagem: "Erro ao listar as vaquinhas"
    });
  }
};

// Buscar rifa por ID
export const buscarVaquinhaPorId = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    res.status(200).json({
      mensagem: "Buscar vaquinha",
      id
    });
  } catch (error) {
    res.status(500).json({
      mensagem: "Erro ao buscar as vaquinhas"
    });
  }
};

// Listar números da rifa
export const listarApoiadores = async (req: Request, res: Response) => {
  try {
    res.status(200).json({
      mensagem: "Listagem dos apoiadores"
    });
  } catch (error) {
    res.status(500).json({
      mensagem: "Erro ao listar os apoiadores"
  });
  }
};
  export const listarSorteios = async (req: Request, res: Response) => {
  try {
    res.status(200).json({
      mensagem: "Listagem dos sorteios"
    });
  } catch (error) {
    res.status(500).json({
      mensagem: "Erro ao listar os sorteios"
    });
  }
};