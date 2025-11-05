const express = require('express');
const auth = require('../Middlewares/auth');
const Event = require('../models/Event');
const router = express.Router();

// get all events of authenticated user
router.get('/', auth, async (req,res)=>{
  const events = await Event.find({ owner: req.user._id }).sort('startTime');
  res.json(events);
});

// create event
router.post('/', auth, async (req, res) => {
  try {
    const { title, startTime, endTime, status } = req.body;

    if (!title || !startTime || !endTime) {
      return res.status(400).json({ message: 'Missing fields' });
    }

    const ev = new Event({
      title,
      startTime,
      endTime,
      status: status || 'BUSY',
      owner: req.user._id,
    });

    await ev.save();
    res.json(ev);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// router.post('/', auth, async (req,res)=>{
//   const { title, startTime, endTime, status } = req.body;
//   const ev = new Event({ title, startTime, endTime, status: status || 'BUSY', owner: req.user._id });
//   await ev.save();
//   res.json(ev);
// });

// update event
router.put('/:id', auth, async (req,res)=>{
  const ev = await Event.findOne({ _id: req.params.id, owner: req.user._id });
  if (!ev) return res.status(404).json({message:'Not found'});
  const { title, startTime, endTime, status } = req.body;
  ev.title = title ?? ev.title;
  ev.startTime = startTime ?? ev.startTime;
  ev.endTime = endTime ?? ev.endTime;
  ev.status = status ?? ev.status;
  await ev.save();
  res.json(ev);
});

// delete
router.delete('/:id', auth, async (req,res)=>{
  const ev = await Event.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!ev) return res.status(404).json({message:'Not found'});
  res.json({message:'deleted'});
});

module.exports = router;
