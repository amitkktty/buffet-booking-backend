import price from "../models/price.js"

export const createPrice = async (req, res) => {
  const {priceWeekdays, priceWeekend, kids, gst} = req.body;
  try {
    const createPrice = await price.create({
      priceWeekdays,
      priceWeekend,
      kids,
      gst,
    });
    res.status(200).json({message: "Price created successfully", data: createPrice});
  } catch (error) {
    res.status(500).json({message: "Price not created"});
  }
}

export const getAllPrice = async (req, res) => {
   try {
    const priceData = await price.findOne();
    if (!priceData) {
      return res.status(404).json({ message: "Price not found" });
    }
    res.status(200).json({ message: "Price fetched successfully", data: priceData });
  } catch (error) {
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
};


export const updatePrice = async (req, res) => {
  try {
    const { priceWeekdays, priceWeekend, kids, gst } = req.body;

    const priceData = await price.findOne();
    if (!priceData) {
      return res.status(404).json({ message: "Price data not found" });
    }

    // Update fields only if values are provided
    if (priceWeekdays !== undefined) priceData.priceWeekdays = priceWeekdays;
    if (priceWeekend !== undefined) priceData.priceWeekend = priceWeekend;
    if (kids !== undefined) priceData.kids = kids;
    if (gst !== undefined) priceData.gst = gst;

    await priceData.save();

    res.status(200).json({ message: "Price updated successfully", data: priceData });
  } catch (error) {
    res.status(500).json({ message: "Internal server error", error: error.message });
  }

};
