const express = require('express');
const auth = require('../Middlewares/auth');
const Event = require('../models/Event');
const SwapRequest = require('../models/SwapRequest');
const router = express.Router();

/**
 * GET /api/swappable-slots
 * return all events from other users that are SWAPPABLE
 */
router.get('/swappable-slots', auth, async (req,res)=>{
  const slots = await Event.find({ owner: { $ne: req.user._id }, status: 'SWAPPABLE' }).populate('owner','name email');
  res.json(slots);
});

/**
 * POST /api/swap-request
 * body: { mySlotId, theirSlotId }
 * requester = logged-in user (offering their own slot mySlotId)
 * requestee = owner of theirSlotId
 */
router.post('/swap-request', auth, async (req,res)=>{
  const { mySlotId, theirSlotId } = req.body;
  const mySlot = await Event.findById(mySlotId);
  const theirSlot = await Event.findById(theirSlotId);
  if (!mySlot || !theirSlot) return res.status(400).json({message:'slots not found'});
  if (String(mySlot.owner) !== String(req.user._id)) return res.status(403).json({message:'mySlot not yours'});
  if (mySlot.status !== 'SWAPPABLE' || theirSlot.status !== 'SWAPPABLE') return res.status(400).json({message:'slots must be SWAPPABLE'});
  if (String(theirSlot.owner) === String(req.user._id)) return res.status(400).json({message:'cannot request your own slot'});

  // create swap request
  const reqDoc = new SwapRequest({
    requester: req.user._id,
    requestee: theirSlot.owner,
    mySlot: mySlot._id,
    theirSlot: theirSlot._id,
    status: 'PENDING'
  });
  // mark both slots SWAP_PENDING to avoid multi-offers
  mySlot.status = 'SWAP_PENDING';
  theirSlot.status = 'SWAP_PENDING';
  await mySlot.save();
  await theirSlot.save();
  await reqDoc.save();
  res.json(reqDoc);
});

/**
 * POST /api/swap-response
 * body: { requestId, accept: true/false }
 *
 * If accepted: swap owners of the two events, set statuses back to BUSY, mark request ACCEPTED
 * If rejected: set events back to SWAPPABLE, mark request REJECTED
 */
router.post('/swap-response', auth, async (req,res)=>{
  const { requestId, accept } = req.body;
  const sw = await SwapRequest.findById(requestId).populate('mySlot theirSlot');
  if (!sw) return res.status(404).json({message:'not found'});
  if (String(sw.requestee) !== String(req.user._id)) return res.status(403).json({message:'not authorized'});

  if (accept) {
    // swap owners
    const mySlotDoc = await Event.findById(sw.mySlot._id);
    const theirSlotDoc = await Event.findById(sw.theirSlot._id);

    const ownerA = mySlotDoc.owner;
    const ownerB = theirSlotDoc.owner;

    mySlotDoc.owner = ownerB;
    theirSlotDoc.owner = ownerA;

    // set statuses back to BUSY
    mySlotDoc.status = 'BUSY';
    theirSlotDoc.status = 'BUSY';

    await mySlotDoc.save();
    await theirSlotDoc.save();

    sw.status = 'ACCEPTED';
    await sw.save();
    return res.json({ message: 'accepted', swap: sw });
  } else {
    // reject
    await Event.findByIdAndUpdate(sw.mySlot._id, { status: 'SWAPPABLE' });
    await Event.findByIdAndUpdate(sw.theirSlot._id, { status: 'SWAPPABLE' });
    sw.status = 'REJECTED';
    await sw.save();
    return res.json({ message: 'rejected', swap: sw });
  }
});

/**
 * GET /api/requests
 * get incoming and outgoing requests for current user
 */
router.get('/requests', auth, async (req,res)=>{
  const incoming = await SwapRequest.find({ requestee: req.user._id }).populate('requester mySlot theirSlot').sort('-createdAt');
  const outgoing = await SwapRequest.find({ requester: req.user._id }).populate('requestee mySlot theirSlot').sort('-createdAt');
  res.json({ incoming, outgoing });
});

module.exports = router;
