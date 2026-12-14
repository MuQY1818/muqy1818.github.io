Ask a robot to pick up a block and put it back where it came from. Halfway through, the gripper is holding the block. The original spot is empty. If the table has no markings, several starting positions could have led to exactly this image.

[Watch the ChainVLA demonstrations](https://muqy1818.github.io/chainvla-web/#video)

## Two questions at the next camera frame

**Where did the block start?** The answer lives in an earlier observation. In ChainVLA, a working state tracks recent progress and a sparse memory keeps evidence from earlier events. Together they supply the context for the next prediction.

**Which way was the arm about to move?** A policy that predicts a sequence of actions often gets a new observation before it finishes the sequence. The part it has yet to execute still tells us something about the intended motion.

## A plan that can change

ChainVLA passes that remaining motion into the next prediction. The decoder predicts every action again using the latest observation. If the block has shifted in the gripper, the policy can adjust the remaining path while keeping the original destination in mind.

This gives a useful way to read a failed rollout. An arm can move smoothly to the wrong spot. It can also remember the correct spot and hesitate every time the policy replans. Tracking where the block belongs and how the arm moves across prediction boundaries helps separate those two failures.

[Paper](https://arxiv.org/abs/2608.02326) · [Experiments and videos](https://muqy1818.github.io/chainvla-web/)
