"use client";

import { Table } from "@mantine/core";
import { Num, formatDistance } from "@milesstill/core";
import type { WeekVolume } from "../../../model/volume";
import { formatWeekRange } from "../../../model/week";
import { useUnits } from "@milesstill/identity";

// The same figures as the chart, as a table. Screen readers read this one, and it can be shown beside the chart.
export function VolumeTable({ weeks }: { weeks: WeekVolume[] }) {
  const { units } = useUnits();
  return (
    <Table withTableBorder withColumnBorders striped>
      <Table.Caption>Distance and runs by week, most recent last</Table.Caption>
      <Table.Thead>
        <Table.Tr>
          <Table.Th scope="col">Week</Table.Th>
          <Table.Th scope="col">Planned</Table.Th>
          <Table.Th scope="col">Actual</Table.Th>
          <Table.Th scope="col">Runs done</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {weeks.map((week) => (
          <Table.Tr key={week.weekStart}>
            <Table.Th scope="row">{formatWeekRange(week.weekStart)}</Table.Th>
            <Table.Td>
              <Num>{formatDistance(week.plannedMetres, units)}</Num>
            </Table.Td>
            <Table.Td>
              <Num>{formatDistance(week.actualMetres, units)}</Num>
            </Table.Td>
            <Table.Td>
              <Num>
                {week.completedRuns} of {week.plannedRuns}
              </Num>
            </Table.Td>
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table>
  );
}
