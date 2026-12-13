import { Request, Response } from "express";

// Listar todas os bingos
export const listarBingos = async (req: Request, res: Response) => {
  try {
    res.status(200).json({
      mensagem: "Listagem dos Bingos"
    });
  } catch (error) {
    res.status(500).json({
      mensagem: "Erro ao listar os Bingos"
    });
  }
};

// Buscar rifa por ID
export const buscarBingoPorId = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    res.status(200).json({
      mensagem: "Buscar bingo",
      id
    });
  } catch (error) {
    res.status(500).json({
      mensagem: "Erro ao buscar bingo"
    });
  }
};

// Listar números da rifa
export const listarCartelas = async (req: Request, res: Response) => {
  try {
    res.status(200).json({
      mensagem: "Listagem das cartelas"
    });
  } catch (error) {
    res.status(500).json({
      mensagem: "Erro ao listar as cartelas"
    });
  }
};