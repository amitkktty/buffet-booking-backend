import Ticket from "../models/Ticket.js";

// User creates a ticket
export const createTicket = async (req, res) => {
  const { subject, message, branchUUID } = req.body;

  try {
    const ticket = new Ticket({
      userUUID: req.user.id,
      subject,
      message,
      branchUUID: branchUUID || null,
    });

    await ticket.save();
    res.status(201).json({ message: "Ticket submitted", ticket });
  } catch (error) {
    res.status(500).json({ message: "Error submitting ticket", error });
  }
};

// User gets their tickets
export const getUserTickets = async (req, res) => {
  const tickets = await Ticket.find({ userUUID: req.user.id });
  res.json(tickets);
};

// Branch gets tickets addressed to it
export const getBranchTickets = async (req, res) => {
  const tickets = await Ticket.find({ branchUUID: req.user.branchUUID });
  res.json(tickets);
};

// Admin gets all tickets
export const getAdminTickets = async (req, res) => {
  const tickets = await Ticket.find().sort({ createdAt: -1 });
  res.json(tickets);
};

// Admin or Branch responds to a ticket
export const respondToTicket = async (req, res) => {
  const { ticketId } = req.params;
  const { message } = req.body;

  const ticket = await Ticket.findById(ticketId);
  if (!ticket) return res.status(404).json({ message: "Ticket not found" });

  const responderUUID = req.user.id || req.user.branchUUID;
  const responderRole = req.user.role;

  ticket.response = {
    message,
    responderUUID,
    responderRole,
    respondedAt: new Date(),
  };
  ticket.status = "closed";

  await ticket.save();
  res.json({ message: "Response submitted", ticket });
};
