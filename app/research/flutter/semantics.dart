// Flutter 3.50.4. Call after pump() inside testWidgets, with semantics enabled.
// Returns data only. A semantic action is not proof of touch or visibility.
import 'dart:ui' as ui;
import 'package:flutter/rendering.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter_test/flutter_test.dart';

typedef NodeJson = Map<String, Object?>;

List<double> _xywh(Rect r) => [r.left, r.top, r.width, r.height];

List<NodeJson> semanticsSnapshot(WidgetTester t) {
  final view = t.binding.renderViews.singleWhere((v) => v.flutterView == t.view);
  final root = view.owner?.semanticsOwner?.rootSemanticsNode;
  if (root == null) throw StateError('Enable semantics and pump the view first.');
  final order = t.semantics.simulatedAccessibilityTraversal(view: t.view).toList();
  final rank = {for (var i = 0; i < order.length; i++) order[i]: i};
  final rows = <NodeJson>[];

  void visit(SemanticsNode node, int? parent, Matrix4 parentToView) {
    final d = node.getSemanticsData();
    final f = d.flagsCollection;
    final matrix = parentToView.clone();
    if (node.transform != null) matrix.multiply(node.transform!);
    final rect = MatrixUtils.transformRect(matrix, d.rect);
    final i = rows.length;
    rows.add({
      'index': i, 'parent': parent, 'merged': node.isMergedIntoParent,
      'simulatedRank': rank[node], 'identifier': d.identifier,
      'label': d.label, 'button': f.isButton, 'hint': d.hint, 'textField': f.isTextField,
      if (d.value.isNotEmpty && !f.isObscured) 'value': d.value,
      'actions': [for (final a in ui.SemanticsAction.values) if (d.hasAction(a)) a.name],
      'selected': f.isSelected.toBoolOrNull(),
      'toggled': f.isToggled.toBoolOrNull(),
      'checked': f.isChecked.name,
      'expanded': f.isExpanded.toBoolOrNull(),
      'required': f.isRequired.toBoolOrNull(),
      'readOnly': f.isReadOnly,
      'liveRegion': f.isLiveRegion,
      'enabled': f.isEnabled.toBoolOrNull(),
      'focused': f.isFocused.toBoolOrNull(),
      'hidden': f.isHidden, 'invisible': node.isInvisible,
      'localRect': _xywh(d.rect),
      'logicalRect': rect.isFinite ? _xywh(rect) : null,
      if (d.scrollPosition?.isFinite ?? false) 'scrollPosition': d.scrollPosition,
      if (d.scrollIndex != null) 'scrollIndex': d.scrollIndex,
      if (d.textSelection case final sel?) 'textSelection': [sel.baseOffset, sel.extentOffset],
    });
    node.visitChildren((child) {
      visit(child, i, matrix);
      return true;
    });
  }

  // The RenderView maps logical coordinates to the engine's physical space.
  visit(root, null, Matrix4.inverted(view.configuration.toMatrix()));
  return rows;
}
