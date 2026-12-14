The [macbot benchmark](https://muqy1818.github.io/macbot/) lists about **165 ms** for a π0.5 prediction on an M5 Pro with MLX. The policy produces 50 actions in one call. Dividing 165 by 50 gives a small number, but the controller still has to wait for the whole chunk before it can use the first action.

## Where the time goes

In a replay of an SO-101 fine-tune, the two camera images took about 24 ms to encode. Processing the input prefix and building the key-value cache took about 99 ms. The action expert then took about 5 ms per denoising step, repeated ten times. The stages were timed separately. In the same experiment, the median for a complete call was 168.53 ms across 30 timed calls.

The prefix alone took longer than all ten denoising steps combined. That puts a limit on what you can gain by trimming the sampler.

## The price of fewer steps

On the same replay, cutting the sampler to two steps brought the median down to 122.40 ms. It also changed the predicted motion. The 99th percentile of arm joint error against the MPS bfloat16 reference rose from 0.416° to 2.466°.

These comparisons used 50 recorded observations from ten episodes. To decide whether to deploy the faster setting, I would look at the first actions the controller actually executes and then measure task success on the robot. A replay can tell you how far two predictions diverge. It cannot tell you whether the gripper still catches the object.

[Timing tables and numerical comparisons](https://muqy1818.github.io/macbot/docs/acceleration/) · [Source code](https://github.com/muqy1818/macbot)
